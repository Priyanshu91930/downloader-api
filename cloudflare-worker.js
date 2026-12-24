/**
 * Bulletproof Cloudflare Worker Downloader API
 * Stage 1: Ultra-Fast Cloudflare Edge Scraping (0.8s)
 * Stage 2: Automatic Vercel Backend Origin Fallback (if Botcahx/scrapers crash)
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const vercelOrigin = (env && env.VERCEL_ORIGIN) || 'https://downloader-api-tau.vercel.app';
    
    // CORS headers for Web UI & Mobile App
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // 0. App-ads.txt & Privacy Policies proxy to Vercel origin
    if (
      url.pathname === '/app-ads.txt' ||
      url.pathname.startsWith('/privacy') ||
      url.pathname.startsWith('/privacy-policy') ||
      url.pathname === '/tiktok-downloader' ||
      url.pathname === '/tiktok' ||
      url.pathname === '/x-saver' ||
      url.pathname === '/pinterest' ||
      url.pathname === '/threads' ||
      url.pathname === '/instagram' ||
      url.pathname === '/instadownloader' ||
      url.pathname === '/twitch' ||
      url.pathname === '/kick' ||
      url.pathname === '/status-saver' ||
      url.pathname === '/statussaver' ||
      url.pathname === '/statusdownloader' ||
      url.pathname === '/snack-video' ||
      url.pathname === '/snackvideo' ||
      url.pathname === '/snack-video-downloader-hd' ||
      url.pathname === '/facebook' ||
      url.pathname === '/facebook-video-downloader-hd' ||
      url.pathname === '/fb-downloader' ||
      url.pathname === '/admob-dashboard' ||
      url.pathname === '/admobdashboard'
    ) {
      return fetch(`${vercelOrigin.replace(/\/+$/, '')}${url.pathname}${url.search}`, {
        method: request.method,
        headers: request.headers,
      });
    }

    // 1. Health check endpoint
    if (url.pathname === '/health' || url.pathname === '/api/health') {
      return new Response(JSON.stringify({ status: true, worker: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    // 2. Platforms list endpoint
    if (url.pathname === '/api/platforms') {
      return new Response(JSON.stringify({
        status: true,
        platforms: ['youtube', 'instagram', 'threads', 'pinterest', 'tiktok', 'snapchat', 'facebook', 'twitter'],
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    // 3. Media Download Endpoint (/api/download/instagram or /api/download/threads or /api/download/pinterest)
    if (url.pathname.startsWith('/api/download/')) {
      const platform = url.pathname.split('/api/download/')[1]?.toLowerCase();

      // Extract raw target query string (handles URLs with unencoded &)
      const rawSearch = url.search;
      let inputUrl = url.searchParams.get('url') || url.searchParams.get('query');
      if (rawSearch.includes('url=')) {
        inputUrl = rawSearch.split('url=')[1];
      }

      if (!inputUrl) {
        return new Response(JSON.stringify({
          success: false,
          error: { message: 'Missing required "url" query parameter.', statusCode: 400 },
        }), { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } });
      }

      // Clean & decode inputUrl
      try { inputUrl = decodeURIComponent(inputUrl); } catch (_) {}
      inputUrl = inputUrl.split('&')[0]; // Clean trailing query parameters

      // STAGE 1: Fast Direct Edge Scraping on Cloudflare
      try {
        let directResult = null;
        if (platform === 'threads' || /threads\.(com|net)/i.test(inputUrl)) {
          directResult = await scrapeThreadsDirectly(inputUrl);
        } else if (platform === 'instagram' || /instagram\.com/i.test(inputUrl)) {
          directResult = await scrapeInstagramDirectly(inputUrl);
        } else if (platform === 'pinterest' || /(pinterest\.[a-z.]+|pin\.it)/i.test(inputUrl)) {
          directResult = await scrapePinterestDirectly(inputUrl);
        } else if (platform === 'tiktok' || /(tiktok\.com|douyin\.com)/i.test(inputUrl)) {
          directResult = await scrapeTikTokDirectly(inputUrl);
        } else if (platform === 'snapchat' || /(snapchat\.com|story\.snapchat\.com)/i.test(inputUrl)) {
          directResult = await scrapeSnapchatDirectly(inputUrl);
        }

        if (directResult && (directResult.url || directResult.video || (directResult.media && directResult.media.length > 0))) {
          const mediaUrl = directResult.url || directResult.video || directResult.media[0].url;
          const isVideo = directResult.type === 'video' || (directResult.media && directResult.media.some(m => m.type === 'video'));
          const normalizedMedia = (directResult.media && directResult.media.length > 0)
            ? directResult.media.map((m, idx) => ({
                label: m.quality || m.label || (m.type === 'video' ? 'HD Video' : (idx === 0 ? 'Image' : 'Cover Image')),
                type: m.type || (m.url.match(/\.(jpg|jpeg|png|webp)/i) ? 'image' : 'video'),
                url: m.url,
              }))
            : [{ label: isVideo ? 'HD Video' : 'Image', type: isVideo ? 'video' : 'image', url: mediaUrl }];

          return new Response(JSON.stringify({
            success: true,
            status: true,
            platform: platform,
            title: directResult.title || `${platform.toUpperCase()} Media`,
            thumbnail: directResult.thumbnail || mediaUrl,
            url: mediaUrl,
            result: {
              type: isVideo ? 'video' : 'image',
              video: isVideo ? (directResult.video || mediaUrl) : null,
              media: directResult.media || [{ quality: isVideo ? 'HD Video' : 'Image', type: isVideo ? 'video' : 'image', url: mediaUrl }],
            },
            normalized: {
              kind: 'media',
              title: directResult.title || `${platform.toUpperCase()} Media`,
              thumbnail: directResult.thumbnail || mediaUrl,
              author: directResult.author || null,
              media: normalizedMedia,
            },
          }), { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } });
        }
      } catch (_) {}

      // STAGE 2: Fallback to Vercel Backend Origin with 28s Extended Budget (Guarantees Success when free APIs crash)
      try {
        const targetVercelUrl = `${vercelOrigin.replace(/\/+$/, '')}${url.pathname}?url=${encodeURIComponent(inputUrl)}`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 28000);

        const vRes = await fetch(targetVercelUrl, {
          method: 'GET',
          headers: {
            'User-Agent': request.headers.get('User-Agent') || 'CloudflareWorkerProxy/1.0',
            'Accept': 'application/json',
          },
          signal: controller.signal,
        });

        clearTimeout(timer);

        if (vRes.ok) {
          const contentType = vRes.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            const data = await vRes.json();
            return new Response(JSON.stringify(data), {
              status: 200,
              headers: { 'Content-Type': 'application/json', ...corsHeaders },
            });
          }
        }
      } catch (_) {}

      return new Response(JSON.stringify({
        success: false,
        error: { message: `Could not fetch media for this ${platform} link. Please check the link and try again.`, statusCode: 404 },
      }), { status: 404, headers: { 'Content-Type': 'application/json', ...corsHeaders } });
    }

    // Default HTML Web UI for root path /
    return new Response(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>HD Video Downloader API</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0d1117; color: #c9d1d9; margin: 0; padding: 40px 20px; display: flex; flex-direction: column; align-items: center; }
    .card { background: #161b22; border: 1px solid #30363d; border-radius: 12px; padding: 28px; max-width: 540px; width: 100%; box-shadow: 0 8px 24px rgba(0,0,0,0.5); }
    h1 { color: #58a6ff; font-size: 22px; margin-top: 0; margin-bottom: 8px; text-align: center; }
    p.sub { color: #8b949e; font-size: 13px; margin-bottom: 20px; text-align: center; }
    code { background: #21262d; color: #79c0ff; padding: 4px 8px; border-radius: 6px; font-size: 13px; word-break: break-all; display: inline-block; margin: 3px 0; }
    .input-box { width: 100%; padding: 12px; border-radius: 8px; border: 1px solid #30363d; background: #0d1117; color: #fff; font-size: 14px; box-sizing: border-box; margin-bottom: 10px; }
    .input-box:focus { outline: none; border-color: #58a6ff; }
    .btn { width: 100%; padding: 12px; border-radius: 8px; border: none; background: #238636; color: #fff; font-weight: bold; font-size: 14px; cursor: pointer; transition: background 0.2s; }
    .btn:hover { background: #2ea043; }
    .btn:disabled { background: #484f58; cursor: not-allowed; }
    .result-box { margin-top: 16px; background: #0d1117; border: 1px solid #30363d; border-radius: 8px; padding: 14px; font-family: monospace; font-size: 12px; white-space: pre-wrap; word-break: break-all; max-height: 250px; overflow-y: auto; display: none; }
    .btn-download { display: inline-block; margin-top: 10px; padding: 10px 16px; background: #1f6feb; color: #fff; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 13px; }
    .endpoints { margin-top: 24px; border-top: 1px solid #30363d; padding-top: 18px; }
    .endpoints h3 { font-size: 14px; color: #8b949e; margin: 0 0 10px 0; }
  </style>
</head>
<body>
  <div class="card">
    <h1>🚀 Downloader API (Cloudflare Worker)</h1>
    <p class="sub">Ultra-Fast Edge Scraping with Automatic Backend Fallback.</p>
    
    <div>
      <input id="linkInput" class="input-box" type="text" placeholder="Paste Instagram, Threads, YouTube, Pinterest link..." autocomplete="off" />
      <button id="fetchBtn" class="btn" type="button">Fetch Download Link</button>
      <div id="downloadContainer" style="display:none;margin-top:12px;text-align:center;"></div>
      <div id="output" class="result-box"></div>
    </div>

    <div class="endpoints">
      <h3>Available API Endpoints:</h3>
      <p>YouTube: <br><code id="ep-yt">/api/download/youtube?url=...</code></p>
      <p>Instagram: <br><code id="ep-ig">/api/download/instagram?url=...</code></p>
      <p>Threads: <br><code id="ep-th">/api/download/threads?url=...</code></p>
      <p>Pinterest: <br><code id="ep-pin">/api/download/pinterest?url=...</code></p>
      <p>TikTok: <br><code id="ep-tt">/api/download/tiktok?url=...</code></p>
      <p>Snapchat: <br><code id="ep-sc">/api/download/snapchat?url=...</code></p>
    </div>
  </div>

  <script>
    const origin = window.location.origin;
    document.getElementById('ep-yt').textContent = origin + '/api/download/youtube?url=YOUR_YOUTUBE_URL';
    document.getElementById('ep-ig').textContent = origin + '/api/download/instagram?url=YOUR_INSTAGRAM_URL';
    document.getElementById('ep-th').textContent = origin + '/api/download/threads?url=YOUR_THREADS_URL';
    document.getElementById('ep-pin').textContent = origin + '/api/download/pinterest?url=YOUR_PINTEREST_URL';
    document.getElementById('ep-tt').textContent = origin + '/api/download/tiktok?url=YOUR_TIKTOK_URL';
    document.getElementById('ep-sc').textContent = origin + '/api/download/snapchat?url=YOUR_SNAPCHAT_URL';

    const input = document.getElementById('linkInput');
    const btn = document.getElementById('fetchBtn');
    const out = document.getElementById('output');
    const dlBox = document.getElementById('downloadContainer');

    function detectPlatform(val) {
      if (/(youtube\.com|youtu\.be)/i.test(val)) return 'youtube';
      if (/instagram\.com/i.test(val)) return 'instagram';
      if (/threads\.(com|net)/i.test(val)) return 'threads';
      if (/(pinterest\.[a-z.]+|pin\.it)/i.test(val)) return 'pinterest';
      if (/tiktok\.com/i.test(val)) return 'tiktok';
      if (/snapchat\.com/i.test(val)) return 'snapchat';
      return 'instagram';
    }

    btn.addEventListener('click', async () => {
      const url = input.value.trim();
      if (!url) return alert('Please paste a media URL first!');
      const p = detectPlatform(url);
      btn.disabled = true;
      btn.textContent = 'Fetching from ' + p + '...';
      out.style.display = 'block';
      out.textContent = 'Requesting ' + origin + '/api/download/' + p + '...';
      dlBox.style.display = 'none';
      dlBox.innerHTML = '';

      try {
        const res = await fetch(origin + '/api/download/' + p + '?url=' + encodeURIComponent(url));
        const data = await res.json();
        out.textContent = JSON.stringify(data, null, 2);

        const mediaUrl = data.url || (data.normalized && data.normalized.media && data.normalized.media[0] && data.normalized.media[0].url) || (data.result && data.result.video);
        if (mediaUrl) {
          dlBox.innerHTML = '<a class="btn-download" href="' + mediaUrl + '" target="_blank" rel="noopener">Direct Download File</a>';
          dlBox.style.display = 'block';
        }
      } catch (err) {
        out.textContent = 'Error: ' + err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Fetch Download Link';
      }
    });
  </script>
</body>
</html>`, {
      status: 200,
      headers: { 'Content-Type': 'text/html;charset=UTF-8', ...corsHeaders },
    });
  },
};

/** Direct Threads Scraper **/
async function scrapeThreadsDirectly(inputUrl) {
  const match = String(inputUrl || '').match(/(?:threads\.(?:com|net)|threads\.net\/share)\/([^/?#]+)/i);
  let shortcode = match ? match[1] : null;
  if (shortcode === 'share') {
    const parts = inputUrl.split('/share/')[1];
    if (parts) shortcode = parts.split('/')[0];
  }
  const cleanCode = shortcode ? shortcode.replace(/[^A-Za-z0-9_-]/g, '') : null;
  const targetUrl = cleanCode ? `https://www.threads.net/t/${cleanCode}` : inputUrl;

  const res = await fetch(targetUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
  });
  if (!res.ok) return null;
  const html = await res.text();

  const media = [];
  const videoVersionsMatches = html.match(/"video_versions":\s*(\[[^\]]+\])/g) || [];
  for (const matchStr of videoVersionsMatches) {
    try {
      const jsonStr = matchStr.replace(/"video_versions":\s*/, '');
      const versions = JSON.parse(jsonStr);
      if (Array.isArray(versions)) {
        versions.forEach((v) => {
          if (v && v.url) {
            const cleanUrl = v.url.replace(/\\/g, '').replace(/\\u0026/g, '&');
            if (!media.some((m) => m.url === cleanUrl)) {
              media.push({ quality: 'HD Video', type: 'video', url: cleanUrl });
            }
          }
        });
      }
    } catch (_) {}
  }

  if (!media.length) {
    const ogVideoMatch = html.match(/meta property="og:video" content="([^"]+)"/i);
    if (ogVideoMatch) {
      const videoUrl = ogVideoMatch[1].replace(/&amp;/g, '&').replace(/\\u0026/g, '&');
      media.push({ quality: 'HD Video', type: 'video', url: videoUrl });
    }
  }

  if (!media.length) return null;
  return { title: 'Threads Video', media, url: media[0].url };
}

/** Direct Instagram Scraper **/
async function scrapeInstagramDirectly(inputUrl) {
  const shortcodeMatch = String(inputUrl || '').match(/(?:instagram\.com|instagr\.am)\/(?:p|reel|reels|tv|share)\/([A-Za-z0-9_-]+)/i);
  const shortcode = shortcodeMatch ? shortcodeMatch[1] : null;
  const targetUrl = shortcode ? `https://www.instagram.com/reel/${shortcode}/` : inputUrl;

  // Engine 1: Facebook Crawler UA Direct HTML Scraping
  try {
    const res = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    if (res.ok) {
      const html = await res.text();
      const media = [];

      const videoVersionsMatches = html.match(/"video_versions":\s*(\[[^\]]+\])/g) || [];
      for (const matchStr of videoVersionsMatches) {
        try {
          const jsonStr = matchStr.replace(/"video_versions":\s*/, '');
          const versions = JSON.parse(jsonStr);
          if (Array.isArray(versions)) {
            versions.forEach((v) => {
              if (v && v.url) {
                const cleanUrl = v.url.replace(/\\/g, '').replace(/\\u0026/g, '&');
                if (!media.some((m) => m.url === cleanUrl)) {
                  media.push({
                    quality: v.width ? `${v.width}x${v.height}` : 'HD Video',
                    type: 'video',
                    url: cleanUrl,
                  });
                }
              }
            });
          }
        } catch (_) {}
      }

      if (!media.length) {
        const ogVideoMatch = html.match(/meta property="og:video" content="([^"]+)"/i) ||
                             html.match(/content="([^"]+)" property="og:video/i);
        if (ogVideoMatch) {
          const videoUrl = ogVideoMatch[1].replace(/&amp;/g, '&').replace(/\\u0026/g, '&');
          media.push({ quality: 'HD Video', type: 'video', url: videoUrl });
        }
      }

      if (media.length > 0) {
        const ogTitleMatch = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
        const title = ogTitleMatch ? ogTitleMatch[1].replace(/&amp;/g, '&') : 'Instagram Reel';
        const ogImageMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
        const thumbnail = ogImageMatch ? ogImageMatch[1].replace(/&amp;/g, '&') : media[0].url;

        return {
          title,
          thumbnail,
          url: media[0].url,
          media,
        };
      }
    }
  } catch (e) {}

  // Engine 2: Direct Embed & Meta Tag Fallback
  try {
    const embedRes = await fetch(`https://www.instagram.com/reel/${shortcode}/`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (embedRes.ok) {
      const html = await embedRes.text();
      const ogVideoMatch = html.match(/meta property="og:video" content="([^"]+)"/i) ||
                           html.match(/content="([^"]+)" property="og:video/i);
      if (ogVideoMatch) {
        const videoUrl = ogVideoMatch[1].replace(/&amp;/g, '&').replace(/\\u0026/g, '&');
        return {
          title: 'Instagram Reel',
          thumbnail: videoUrl,
          url: videoUrl,
          media: [{ quality: 'HD Video', type: 'video', url: videoUrl }],
        };
      }
    }
  } catch (_) {}

  return null;
}

/** Direct Pinterest Scraper **/
async function scrapePinterestDirectly(inputUrl) {
  try {
    let url = String(inputUrl || '').trim();
    if (!url) return null;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

    const res = await fetch(url, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) return null;
    const html = await res.text();

    let videoUrl = null;
    let title = null;
    let description = null;
    let thumbnail = null;
    let author = null;

    // 1. JSON-LD structured data (often has VideoObject for video pins)
    const ldMatches = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
    for (const tag of ldMatches) {
      try {
        const jsonContent = tag.replace(/<script[^>]*type=["']application\/ld\+json["'][^>]*>/i, '').replace(/<\/script>/i, '').trim();
        const data = JSON.parse(jsonContent);
        const items = Array.isArray(data) ? data : data['@graph'] ? data['@graph'] : [data];
        for (const item of items) {
          if (item && item['@type'] === 'VideoObject') {
            if (item.contentUrl) videoUrl = item.contentUrl;
            if (item.name && !title) title = item.name;
            if (item.description && !description) description = item.description;
            if (item.thumbnailUrl && !thumbnail) thumbnail = item.thumbnailUrl;
            if (item.creator && item.creator.name && !author) author = item.creator.name;
          }
          if (item && (item['@type'] === 'SocialMediaPosting' || item['@type'] === 'ImageObject')) {
            if (item.headline && !title) title = item.headline;
            if (item.articleBody && !description) description = item.articleBody;
            if (item.image && !thumbnail) thumbnail = item.image;
            if (item.author && item.author.name && !author) author = item.author.name;
          }
        }
      } catch (_) {}
    }

    // 2. Direct MP4 links from v1.pinimg.com
    if (!videoUrl) {
      const mp4Matches = html.match(/https?:\/\/(?:v1|v2|v3)\.pinimg\.com\/videos\/[^\s"'<>]+\.mp4/gi);
      if (mp4Matches && mp4Matches.length > 0) {
        videoUrl = mp4Matches.find(u => u.includes('720w') || u.includes('1080w')) || mp4Matches.find(u => u.includes('expMp4')) || mp4Matches[0];
      }
    }

    // 3. Convert HLS .m3u8 to expMp4
    if (!videoUrl) {
      const m3u8Match = html.match(/https?:\/\/(?:v1|v2|v3)\.pinimg\.com\/videos\/([a-zA-Z0-9_-]+)\/hls\/([^\s"'<>]+\.m3u8)/i);
      if (m3u8Match) {
        const sub = m3u8Match[1];
        const file = m3u8Match[2].replace('.m3u8', '_720w.mp4');
        videoUrl = `https://v1.pinimg.com/videos/${sub}/expMp4/${file}`;
      }
    }

    // 4. OpenGraph fallbacks
    if (!title) {
      const ogTitle = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i) ||
                      html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:title["']/i);
      if (ogTitle) title = ogTitle[1].replace(/&amp;/g, '&');
    }
    if (!thumbnail) {
      const ogImg = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ||
                    html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:image["']/i);
      if (ogImg) thumbnail = ogImg[1].replace(/&amp;/g, '&');
    }
    if (!description) {
      const ogDesc = html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i) ||
                     html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:description["']/i);
      if (ogDesc) description = ogDesc[1].replace(/&amp;/g, '&');
    }

    if (thumbnail) thumbnail = thumbnail.replace(/\\/g, '');
    if (videoUrl) videoUrl = videoUrl.replace(/\\/g, '');

    const isVideo = Boolean(videoUrl);
    const media = [];
    if (videoUrl) {
      media.push({ quality: 'HD Video', type: 'video', url: videoUrl });
    }
    if (thumbnail) {
      media.push({ quality: videoUrl ? 'Cover Image' : 'Image', type: 'image', url: thumbnail });
    }

    if (!media.length) return null;

    return {
      title: title || 'Pinterest Media',
      thumbnail: thumbnail || (videoUrl ? videoUrl : null),
      url: media[0].url,
      type: isVideo ? 'video' : 'image',
      video: videoUrl || null,
      author,
      media,
    };
  } catch (_) {
    return null;
  }
}

/** Direct TikTok Scraper (TikWM + TikMate Fallback) **/
async function scrapeTikTokDirectly(inputUrl) {
  let cleanUrl = String(inputUrl || '').trim();
  if (!cleanUrl) return null;
  if (!/^https?:\/\//i.test(cleanUrl)) cleanUrl = `https://${cleanUrl}`;

  // Engine 1: TikWM Direct API
  try {
    const res = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(cleanUrl)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'application/json',
      },
    });

    if (res.ok) {
      const json = await res.json();
      if (json && json.code === 0 && json.data) {
        const d = json.data;
        const media = [];

        if (d.hdplay && typeof d.hdplay === 'string') {
          media.push({ label: 'HD Video (No Watermark)', quality: 'HD Video (No Watermark)', type: 'video', url: d.hdplay });
        }
        if (d.play && typeof d.play === 'string') {
          media.push({ label: d.hdplay ? 'Video (Standard)' : 'Video (No Watermark)', quality: d.hdplay ? 'Video (Standard)' : 'Video (No Watermark)', type: 'video', url: d.play });
        }
        if (d.music && typeof d.music === 'string') {
          media.push({ label: 'Audio (MP3 Track)', quality: 'Audio (MP3 Track)', type: 'audio', url: d.music });
        }
        if (Array.isArray(d.images)) {
          d.images.forEach((img, i) => {
            if (typeof img === 'string' && img.startsWith('http')) {
              media.push({ label: `Photo ${i + 1}`, quality: `Photo ${i + 1}`, type: 'image', url: img });
            }
          });
        }

        if (media.length > 0) {
          const videoUrl = d.hdplay || d.play || null;
          return {
            title: d.title || 'TikTok Video',
            thumbnail: d.cover || d.origin_cover || (media[0] ? media[0].url : null),
            author: d.author?.nickname || d.author?.unique_id || 'TikTok Creator',
            url: videoUrl || media[0].url,
            type: videoUrl ? 'video' : 'image',
            video: videoUrl,
            media,
          };
        }
      }
    }
  } catch (_) {}

  // Engine 2: TikMate API Fallback
  try {
    const res = await fetch('https://api.tikmate.app/api/lookup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      body: `url=${encodeURIComponent(cleanUrl)}`,
    });

    if (res.ok) {
      const d = await res.json();
      if (d && d.token && d.id) {
        const downloadUrl = `https://tikmate.app/download/${d.token}/${d.id}.mp4`;
        return {
          title: d.desc || 'TikTok Video',
          thumbnail: d.cover || null,
          author: d.author_name || d.author_id || 'TikTok Creator',
          url: downloadUrl,
          type: 'video',
          video: downloadUrl,
          media: [{ label: 'Video (No Watermark)', quality: 'Video (No Watermark)', type: 'video', url: downloadUrl }],
        };
      }
    }
  } catch (_) {}

  return null;
}



/** Direct Snapchat Scraper (Spotlight & Story Feed Extraction) **/
async function scrapeSnapchatDirectly(inputUrl) {
  let cleanUrl = String(inputUrl || '').trim();
  if (!cleanUrl) return null;
  if (!/^https?:\/\//i.test(cleanUrl)) cleanUrl = 'https://' + cleanUrl;

  try {
    const res = await fetch(cleanUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
    });

    if (!res.ok) return null;
    const finalUrl = res.url || cleanUrl;
    const rawHtml = await res.text();
    const html = rawHtml.replace(/\\"/g, '"').replace(/\\u0026/g, '&').replace(/\\\//g, '/');

    const spotlightObjects = [];
    const videoMatches = [...html.matchAll(/"videoPreviewUrl"\s*:\s*"([^"]+)"/g)];

    for (const match of videoMatches) {
      const videoUrl = match[1];
      const matchIdx = match.index;
      const scopeStart = Math.max(0, matchIdx - 1200);
      const scopeEnd = Math.min(html.length, matchIdx + 800);
      const scope = html.slice(scopeStart, scopeEnd);

      const thumbMatch = scope.match(/"thumbnailUrl"\s*:\s*"([^"]+)"/);
      const titleMatch = scope.match(/"title"\s*:\s*"([^"]+)"/);
      const creatorMatch = scope.match(/"creatorName"\s*:\s*"([^"]+)"/);
      const hrefMatch = scope.match(/"href"\s*:\s*"([^"]+)"/);

      spotlightObjects.push({
        videoUrl,
        thumbnailUrl: thumbMatch ? thumbMatch[1] : null,
        title: titleMatch ? titleMatch[1] : null,
        creatorName: creatorMatch ? creatorMatch[1] : null,
        href: hrefMatch ? hrefMatch[1] : null,
      });
    }

    let targetItem = null;
    const idMatch = finalUrl.match(/spotlight\/([A-Za-z0-9_-]+)/i);
    const targetId = idMatch ? idMatch[1] : null;

    if (targetId && spotlightObjects.length > 0) {
      targetItem = spotlightObjects.find(item => item.href && item.href.includes(targetId)) || spotlightObjects[0];
    } else if (spotlightObjects.length > 0) {
      targetItem = spotlightObjects[0];
    }

    if (targetItem && targetItem.videoUrl) {
      const title = targetItem.title || 'Snapchat Spotlight';
      const thumbnail = targetItem.thumbnailUrl || null;
      let author = targetItem.creatorName;
      if (!author && targetItem.href) {
        const seg = targetItem.href.split('/')[1];
        if (seg) author = seg.replace(/^@/, '');
      }
      if (!author) author = 'Snapchat Creator';

      return {
        title,
        thumbnail,
        author,
        url: targetItem.videoUrl,
        type: 'video',
        video: targetItem.videoUrl,
        media: [
          {
            quality: 'HD Video',
            label: 'HD Video (MP4)',
            type: 'video',
            url: targetItem.videoUrl,
          }
        ],
      };
    }

    // Fallback: OpenGraph tags
    const ogVideo = html.match(/<meta[^>]*property=["']og:video(?::secure_url)?["'][^>]*content=["']([^"']+)["']/i) ||
                    html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:video(?::secure_url)?["']/i);
    const ogImage = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ||
                    html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:image["']/i);
    const ogTitle = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i) ||
                    html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:title["']/i);

    if (ogVideo && ogVideo[1]) {
      const videoUrl = ogVideo[1];
      return {
        title: ogTitle ? ogTitle[1] : 'Snapchat Media',
        thumbnail: ogImage ? ogImage[1] : null,
        url: videoUrl,
        type: 'video',
        video: videoUrl,
        media: [{ quality: 'HD Video', label: 'HD Video', type: 'video', url: videoUrl }],
      };
    }

    return null;
  } catch (_) {
    return null;
  }
}
