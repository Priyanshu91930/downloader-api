/**
 * Per-platform normalizer for raw btch-downloader responses.
 *
 * Why this exists: btch-downloader returns a genuinely different shape for
 * every platform — flat objects (`youtube`: {mp3, mp4}), objects with
 * platform-specific key names (`facebook`: {Normal_video, HD}), arrays of
 * single-key "variant" objects (`twitter`: {url: [{hd}, {sd}]}), and results
 * nested 1-3 levels deep under repeated `result`/`data` wrappers
 * (`gdrive`, `pinterest`, `douyin`). A single generic heuristic can't
 * reliably parse all of that — confirmed against real captured responses,
 * several shapes silently produced zero usable links or the wrong media
 * type. Each function below targets one platform's *actual, observed*
 * response shape instead of guessing.
 *
 * Every handler returns one of:
 *   { kind: "media", title, thumbnail, author, media: [{ label, type, url }] }
 *   { kind: "list",  items: [{ title, url, thumbnail, type, meta, downloadable }] }
 *   null  — handler couldn't find anything usable; caller should fall back
 *           to the generic client-side parser.
 *
 * `downloadable` on a list item distinguishes a direct media URL (e.g. a
 * Pinterest search hit's image, which the fetch-media proxy can stream) from
 * a source-page link (e.g. a YouTube search hit's watch-page URL, which
 * isn't itself downloadable — it needs to be re-run through the `youtube`
 * platform first).
 */

const VIDEO_EXT = /\.(mp4|webm|mov|m4v)(\?|$)/i;
const AUDIO_EXT = /\.(mp3|m4a|aac|ogg|wav)(\?|$)/i;
const IMAGE_EXT = /\.(jpe?g|png|gif|webp)(\?|$)/i;

function isUrl(v) {
  return typeof v === "string" && /^https?:\/\/\S+$/i.test(v);
}

/**
 * Single source of truth for "what kind of media is this", used by every
 * handler below. Checks the strongest signal first (an explicit MIME type
 * or file extension) before falling back to keyword guesses from a label —
 * CDN links frequently carry no file extension at all (they're signed
 * token endpoints), so the label/key name is often the only real signal.
 */
function guessMediaType({ label, url, mimetype, ext } = {}) {
  const mt = String(mimetype || "").toLowerCase();
  if (mt.startsWith("video/")) return "video";
  if (mt.startsWith("audio/")) return "audio";
  if (mt.startsWith("image/")) return "image";

  const e = String(ext || "").toLowerCase().replace(/^\./, "");
  if (["mp4", "webm", "mov", "m4v"].includes(e)) return "video";
  if (["mp3", "m4a", "aac", "wav", "ogg"].includes(e)) return "audio";
  if (["jpg", "jpeg", "png", "gif", "webp"].includes(e)) return "image";

  if (VIDEO_EXT.test(url || "")) return "video";
  if (AUDIO_EXT.test(url || "")) return "audio";
  if (IMAGE_EXT.test(url || "")) return "image";

  const l = String(label || "").toLowerCase();
  if (/video/.test(l)) return "video";
  if (/(audio|music|song)/.test(l)) return "audio";
  if (/(image|photo|cover|artwork|thumb)/.test(l)) return "image";
  return "file";
}

// --- youtube: {developer, status, title, thumbnail, author, mp3, mp4} ---
function youtube(raw) {
  const inner = raw && raw.result && typeof raw.result === "object" ? raw.result : null;
  const target = inner ? { ...inner, ...raw } : raw;
  const media = [];

  // Check custom media array first (from direct scraper)
  const rawMediaList = Array.isArray(target.media) ? target.media : Array.isArray(inner && inner.media) ? inner.media : Array.isArray(raw.media) ? raw.media : [];
  for (const m of rawMediaList) {
    if (m && isUrl(m.url) && !media.some((x) => x.url === m.url)) {
      media.push({ label: m.label || m.quality || "Media", type: m.type || guessMediaType(m), url: m.url });
    }
  }

  if (isUrl(target.mp4)) {
    const is1080 = String(target.mp4).includes("itag=137");
    const is720 = String(target.mp4).includes("itag=22");
    const is480 = String(target.mp4).includes("itag=135");
    const quality = is1080 ? "1080p FHD" : is720 ? "720p HD" : is480 ? "480p" : "360p SD";
    if (!media.some((x) => x.url === target.mp4)) {
      media.push({ label: `MP4 Video (${quality})`, type: "video", url: target.mp4 });
    }
  } else if (isUrl(target.video)) {
    if (!media.some((x) => x.url === target.video)) {
      media.push({ label: "MP4 Video", type: "video", url: target.video });
    }
  }

  if (isUrl(target.mp3)) {
    if (!media.some((x) => x.url === target.mp3)) {
      media.push({ label: "MP3 Audio (High Quality)", type: "audio", url: target.mp3 });
    }
  } else if (isUrl(target.audio)) {
    if (!media.some((x) => x.url === target.audio)) {
      media.push({ label: "MP3 Audio", type: "audio", url: target.audio });
    }
  }

  return { kind: "media", title: target.title || raw.title || null, thumbnail: target.thumbnail || raw.thumbnail || null, author: target.author || raw.author || null, media };
}

// --- youtube-search: {developer, status, result: {status, all: [...]}} ---
// `all` items are search hits (a video's *watch page*, or a playlist), not
// downloadable files — they need to be re-run through the `youtube`
// platform to actually get a download link, so downloadable: false.
function youtubeSearch(raw) {
  const inner = raw && raw.result;
  const all = inner && Array.isArray(inner.all) ? inner.all : [];
  const items = all
    .filter((it) => isUrl(it && it.url))
    .map((it) => ({
      title: it.title || null,
      url: it.url,
      thumbnail: it.thumbnail || it.image || null,
      type: it.type === "list" ? "playlist" : "video",
      meta: it.type === "list" ? (it.videoCount != null ? `${it.videoCount} videos` : null) : it.timestamp || (it.duration && it.duration.timestamp) || null,
      downloadable: false,
    }));
  return { kind: "list", items };
}

// --- instagram: handles multiple response shapes from btch-downloader / scraper ---
function instagram(raw) {
  if (!raw) return null;

  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (Array.isArray(raw.result)) {
    list = raw.result;
  } else if (Array.isArray(raw.data)) {
    list = raw.data;
  } else if (Array.isArray(raw.url)) {
    list = raw.url;
  } else if (typeof raw === "object") {
    if (raw.url || raw.download_url || raw.video || raw.link || raw.dlink || raw.hd || raw.sd) {
      list = [raw];
    }
  }

  const media = [];
  let thumbnail = raw.thumbnail || raw.cover || raw.image || null;

  list.forEach((it, i) => {
    if (typeof it === "string" && isUrl(it)) {
      media.push({
        label: list.length > 1 ? `Media ${i + 1}` : "Video",
        type: guessMediaType({ label: "video", url: it }),
        url: it,
      });
    } else if (it && typeof it === "object") {
      const u = it.url || it.download_url || it.video || it.link || it.dlink || it.hd || it.sd;
      if (isUrl(u)) {
        if (!thumbnail && (it.thumbnail || it.cover || it.image)) {
          thumbnail = it.thumbnail || it.cover || it.image;
        }
        media.push({
          label: list.length > 1 ? (it.quality || `Media ${i + 1}`) : "Video",
          type: guessMediaType({ label: "video", url: u }),
          url: u,
        });
      }
    }
  });

  if (!thumbnail && media[0] && media[0].url) {
    thumbnail = media[0].url;
  }

  if (!media.length) return null;
  return {
    kind: "media",
    title: raw.title || raw.caption || null,
    thumbnail,
    author: raw.author || raw.username || null,
    media,
  };
}

// --- facebook: {developer, status, Normal_video, HD} ---
const FACEBOOK_LABELS = { Normal_video: "SD", HD: "HD" };
function facebook(raw) {
  const media = [];
  for (const [key, val] of Object.entries(raw)) {
    if (["developer", "status", "success", "error"].includes(key)) continue;
    if (isUrl(val)) media.push({ label: FACEBOOK_LABELS[key] || key, type: "video", url: val });
  }
  return { kind: "media", title: null, thumbnail: null, author: null, media };
}

// --- tiktok: handles direct scraper or btch-downloader responses ---
function tiktok(raw) {
  if (!raw) return null;
  if (raw.normalized && raw.normalized.kind === "media" && Array.isArray(raw.normalized.media) && raw.normalized.media.length > 0) {
    return raw.normalized;
  }

  const inner = raw.result && typeof raw.result === "object" ? raw.result : null;
  const target = inner ? { ...inner, ...raw } : raw;
  const media = [];

  const rawMediaList = Array.isArray(target.media)
    ? target.media
    : Array.isArray(inner && inner.media)
    ? inner.media
    : Array.isArray(raw.media)
    ? raw.media
    : [];

  for (const m of rawMediaList) {
    if (m && isUrl(m.url) && !media.some((x) => x.url === m.url)) {
      media.push({
        label: m.label || m.quality || "Media",
        type: m.type || guessMediaType(m),
        url: m.url,
      });
    }
  }

  const videos = Array.isArray(target.video) ? target.video.filter(isUrl) : isUrl(target.video) ? [target.video] : [];
  const audios = Array.isArray(target.audio) ? target.audio.filter(isUrl) : isUrl(target.audio) ? [target.audio] : [];

  videos.forEach((url, i) => {
    if (!media.some((x) => x.url === url)) {
      media.push({ label: videos.length > 1 ? `Video ${i + 1}` : "Video (No Watermark)", type: "video", url });
    }
  });

  audios.forEach((url, i) => {
    if (!media.some((x) => x.url === url)) {
      media.push({ label: audios.length > 1 ? `Audio ${i + 1}` : "Audio (MP3)", type: "audio", url });
    }
  });

  if (Array.isArray(target.images)) {
    target.images.forEach((img, i) => {
      const u = typeof img === "string" ? img : img && img.url;
      if (isUrl(u) && !media.some((x) => x.url === u)) {
        media.push({ label: `Photo ${i + 1}`, type: "image", url: u });
      }
    });
  }

  if (!media.length) return null;

  return {
    kind: "media",
    title: target.title || raw.title || null,
    thumbnail: target.thumbnail || raw.thumbnail || target.cover || raw.cover || (media[0] ? media[0].url : null),
    author: target.author || raw.author || null,
    media,
  };
}


// --- snapchat: handles direct scraper or custom responses ---
function snapchat(raw) {
  if (!raw) return null;
  if (raw.normalized && raw.normalized.kind === "media" && Array.isArray(raw.normalized.media) && raw.normalized.media.length > 0) {
    return raw.normalized;
  }

  const inner = raw.result && typeof raw.result === "object" ? raw.result : null;
  const target = inner ? { ...inner, ...raw } : raw;
  const media = [];

  const rawMediaList = Array.isArray(target.media)
    ? target.media
    : Array.isArray(inner && inner.media)
    ? inner.media
    : Array.isArray(raw.media)
    ? raw.media
    : [];

  for (const m of rawMediaList) {
    if (m && isUrl(m.url) && !media.some((x) => x.url === m.url)) {
      media.push({
        label: m.label || m.quality || "HD Video",
        type: m.type || guessMediaType(m),
        url: m.url,
      });
    }
  }

  const videos = Array.isArray(target.video) ? target.video.filter(isUrl) : isUrl(target.video) ? [target.video] : [];
  videos.forEach((url, i) => {
    if (!media.some((x) => x.url === url)) {
      media.push({ label: videos.length > 1 ? ("Video " + (i + 1)) : "HD Video", type: "video", url });
    }
  });

  if (!media.length) return null;

  return {
    kind: "media",
    title: target.title || raw.title || "Snapchat Spotlight",
    thumbnail: target.thumbnail || raw.thumbnail || target.cover || raw.cover || (media[0] ? media[0].url : null),
    author: target.author || raw.author || null,
    media,
  };
}

// --- twitter: {title, url: [{hd: "..."}, {sd: "..."}]} ---
function twitter(raw) {
  const media = [];
  (Array.isArray(raw.url) ? raw.url : []).forEach((entry) => {
    if (entry && typeof entry === "object") {
      for (const [quality, url] of Object.entries(entry)) {
        if (isUrl(url)) media.push({ label: quality.toUpperCase(), type: "video", url });
      }
    }
  });
  return { kind: "media", title: raw.title || null, thumbnail: null, author: null, media };
}

// --- mediafire: {result: {filename, filesize, ext, mimetype, url, owner}} ---
function mediafire(raw) {
  const d = raw.result || raw;
  if (!d || !isUrl(d.url)) return null;
  return {
    kind: "media",
    title: d.filename || null,
    thumbnail: null,
    author: d.owner || null,
    media: [{ label: d.filename || "File", type: guessMediaType({ url: d.url, mimetype: d.mimetype, ext: d.ext }), url: d.url }],
  };
}

// --- capcut: {title, originalVideoUrl, coverUrl, authorName} ---
function capcut(raw) {
  const media = [];
  if (isUrl(raw.originalVideoUrl)) media.push({ label: "Video", type: "video", url: raw.originalVideoUrl });
  return { kind: "media", title: raw.title || null, thumbnail: raw.coverUrl || null, author: raw.authorName || null, media };
}

// --- gdrive: {result: {data: {filename, filesize, downloadUrl}}} ---
function gdrive(raw) {
  const d = (raw.result && raw.result.data) || raw.data || {};
  if (!isUrl(d.downloadUrl)) return null;
  return {
    kind: "media",
    title: d.filename || null,
    thumbnail: null,
    author: null,
    media: [{ label: d.filename || "File", type: guessMediaType({ url: d.downloadUrl, ext: (d.filename || "").split(".").pop() }), url: d.downloadUrl }],
  };
}

// --- douyin: {result: {data: {title, thumbnail, links: [{quality, url}]}}} ---
function douyin(raw) {
  const d = (raw.result && raw.result.data) || raw.data || {};
  const links = Array.isArray(d.links) ? d.links : [];
  const media = links.filter((l) => isUrl(l && l.url)).map((l) => ({ label: l.quality || "Video", type: "video", url: l.url }));
  return { kind: "media", title: d.title || null, thumbnail: d.thumbnail || null, author: null, media };
}

// --- soundcloud: {result: {title, thumbnail, audio, downloadMp3, downloadArtwork}} ---
function soundcloud(raw) {
  const d = raw.result || raw;
  const media = [];
  const mp3 = isUrl(d.downloadMp3) ? d.downloadMp3 : d.audio;
  if (isUrl(mp3)) media.push({ label: "MP3 Audio", type: "audio", url: mp3 });
  return { kind: "media", title: d.title || null, thumbnail: d.thumbnail || d.downloadArtwork || null, author: null, media };
}

// --- pinterest: TWO very different shapes depending on url vs search-term input ---
// Search (by query): result.result -> {query, count, result: [pin, ...]}
// Single pin (by url): result.result -> the pin object itself {id, title, images, video_url, user, ...}
function pinterest(raw) {
  const layer = raw && raw.result;
  if (!layer) return null;

  const searchPayload = layer.result;
  if (searchPayload && Array.isArray(searchPayload.result)) {
    const items = searchPayload.result
      .filter((p) => isUrl(p.video_url) || isUrl(p.image_url) || (p.images && isUrl(p.images.original)))
      .map((p) => {
        const url = isUrl(p.video_url) ? p.video_url : (p.images && p.images.original) || p.image_url;
        return {
          title: p.title || (p.description && p.description.trim()) || null,
          url,
          thumbnail: (p.images && (p.images.medium || p.images.large)) || p.image_url || null,
          type: isUrl(p.video_url) ? "video" : "image",
          meta: p.uploader ? p.uploader.full_name : null,
          downloadable: true,
        };
      });
    return { kind: "list", items };
  }

  // Single-pin shape
  const pin = (layer.result && typeof layer.result === "object" ? layer.result : layer) || {};
  const images = pin.images || {};
  const bestImage = (images.orig && images.orig.url) || images["736x"]?.url || images["600x315"]?.url || pin.image || null;
  const media = [];
  const videoUrl =
    (isUrl(pin.video_url) && pin.video_url) ||
    (isUrl(pin.video) && pin.video) ||
    (pin.videos && isUrl(pin.videos.V_720P?.url) && pin.videos.V_720P.url) ||
    (pin.videos && isUrl(pin.videos.v720P?.url) && pin.videos.v720P.url) ||
    (pin.videos && isUrl(pin.videos.V_HLSV4?.url) && pin.videos.V_HLSV4.url) ||
    (pin.videos && typeof pin.videos === "object" && Object.values(pin.videos).find((v) => isUrl(v?.url))?.url) ||
    null;

  if (isUrl(videoUrl)) media.push({ label: "HD Video", type: "video", url: videoUrl });
  if (isUrl(bestImage)) media.push({ label: media.length ? "Cover Image" : "Image", type: "image", url: bestImage });
  if (!media.length) return null;
  return {
    kind: "media",
    title: pin.title || (pin.description && pin.description.trim()) || null,
    thumbnail: bestImage || (pin.videos?.V_720P?.thumbnail) || null,
    author: pin.user ? (pin.user.full_name || pin.user.username) : null,
    media,
  };
}

// --- threads: {developer, status, result: {status, type, video, download, image}} ---
function threads(raw) {
  if (!raw) return null;
  const res = (raw.result && typeof raw.result === "object") ? raw.result : raw;
  const media = [];
  const videoUrl = res.video || res.url || res.download || (typeof res === "string" && isUrl(res) ? res : null);
  if (isUrl(videoUrl)) {
    media.push({ label: "Video", type: "video", url: videoUrl });
  }
  const imageUrl = res.image || res.thumbnail || res.cover;
  if (isUrl(imageUrl)) {
    media.push({ label: "Image", type: "image", url: imageUrl });
  }
  if (!media.length) return null;
  return {
    kind: "media",
    title: res.title || raw.title || null,
    thumbnail: isUrl(imageUrl) ? imageUrl : (isUrl(videoUrl) ? videoUrl : null),
    author: res.author || raw.author || null,
    media,
  };
}

// --- twitch: clips & vods direct structure ---
function twitch(raw) {
  if (!raw) return null;
  const res = raw.result || raw;
  const mediaList = Array.isArray(res.media) ? res.media : [];
  const media = mediaList.map((m) => ({
    label: m.label || (m.quality ? `Video ${m.quality}` : "Video"),
    type: "video",
    url: m.url,
    extension: m.extension || (m.url && m.url.includes(".m3u8") ? "m3u8" : "mp4"),
  }));
  return {
    kind: "media",
    title: res.title || raw.title || null,
    thumbnail: res.thumbnail || raw.thumbnail || null,
    author: res.author || raw.author || null,
    duration: res.duration || raw.duration || null,
    media,
  };
}

// --- kick: videos, vods, clips ---
function kick(raw) {
  if (!raw) return null;
  const res = raw.result || raw;
  const mediaList = Array.isArray(res.media) ? res.media : [];
  const media = mediaList.map((m) => ({
    label: m.label || (m.quality ? `Video ${m.quality}` : "Video"),
    type: "video",
    url: m.url,
    extension: m.extension || (m.url && m.url.includes(".m3u8") ? "m3u8" : "mp4"),
  }));
  return {
    kind: "media",
    title: res.title || raw.title || null,
    thumbnail: res.thumbnail || raw.thumbnail || null,
    author: res.author || raw.author || null,
    duration: res.duration || raw.duration || null,
    media,
  };
}

const HANDLERS = {
  kick,
  twitch,
  youtube,
  "youtube-search": youtubeSearch,
  instagram,
  facebook,
  tiktok,
  twitter,
  mediafire,
  capcut,
  gdrive,
  douyin,
  soundcloud,
  pinterest,
  threads,
  snapchat,
};

/**
 * @param {string} platform - the PLATFORMS registry key (e.g. "youtube-search")
 * @param {unknown} raw - the exact value returned by the btch-downloader function
 * @returns {object|null} a normalized {kind, ...} object, or null if there's no
 *   handler for this platform yet, or the handler found nothing usable — in
 *   either case the caller should fall back to the generic client-side parser.
 */
function normalizeResult(platform, raw) {
  if (!raw || typeof raw !== "object") return null;
  const handler = HANDLERS[platform];
  if (!handler) return null;

  let out;
  try {
    out = handler(raw);
  } catch {
    // A handler bug (unexpected shape variant we haven't seen) should
    // degrade to the generic fallback, never break the whole response.
    return null;
  }
  if (!out) return null;

  if (out.kind === "media") {
    out.media = (out.media || []).filter((m) => m && isUrl(m.url));
    if (!out.media.length) return null;
  } else if (out.kind === "list") {
    out.items = (out.items || []).filter((it) => it && isUrl(it.url));
    if (!out.items.length) return null;
  } else {
    return null;
  }
  return out;
}

/**
 * Trims a list-shaped platform's raw response IN PLACE to `limit` entries,
 * before normalizeResult ever sees it — so the raw JSON (what the "raw"
 * toggle shows, and what any direct API caller gets back) and the
 * `normalized` view both reflect the same, already-trimmed list. No-op for
 * every other shape (including Pinterest's *single-pin* response, which has
 * no list to trim).
 */
function truncateListResult(platform, data, limit) {
  if (!data || typeof data !== "object" || !Number.isFinite(limit)) return data;

  if (platform === "youtube-search") {
    const inner = data.result;
    if (inner && typeof inner === "object") {
      if (Array.isArray(inner.all)) inner.all = inner.all.slice(0, limit);
      if (Array.isArray(inner.videos)) inner.videos = inner.videos.slice(0, limit);
    }
  } else if (platform === "pinterest") {
    const searchPayload = data.result && data.result.result;
    if (searchPayload && Array.isArray(searchPayload.result)) {
      searchPayload.result = searchPayload.result.slice(0, limit);
      if (typeof searchPayload.count === "number") searchPayload.count = Math.min(searchPayload.count, limit);
    }
    // Single-pin shape (searchPayload has no .result array) is left untouched.
  }

  return data;
}

function hasHandler(platform) {
  return Object.prototype.hasOwnProperty.call(HANDLERS, platform);
}

module.exports = { normalizeResult, guessMediaType, truncateListResult, hasHandler };
