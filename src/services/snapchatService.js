/**
 * Ultra-Fast Direct Snapchat Downloader Service
 * Extracts high-quality MP4 videos and thumbnails from public Snapchat Spotlight, stories, and share links
 * without third-party API dependencies or keys.
 */

function isSnapchatUrl(input) {
  return /(?:https?:\/\/)?(?:[a-zA-Z0-9-]+\.)?(?:snapchat\.com|story\.snapchat\.com)\/\S+/i.test(String(input || ''));
}

async function expandSnapchatUrl(inputUrl) {
  let url = String(inputUrl || '').trim();
  if (!url) return url;
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

  if (/(?:t\.snapchat\.com|snapchat\.com\/t\/)/i.test(url)) {
    try {
      const res = await fetch(url, {
        method: 'HEAD',
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        },
        signal: AbortSignal.timeout(4500),
      });
      if (res && res.url && res.url !== url) {
        return res.url;
      }
    } catch (_) {
      try {
        const res = await fetch(url, {
          method: 'GET',
          redirect: 'follow',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          },
          signal: AbortSignal.timeout(4500),
        });
        if (res && res.url && res.url !== url) {
          return res.url;
        }
      } catch (__) {}
    }
  }

  return url;
}

async function scrapeSnapchatDirectly(inputUrl) {
  let cleanUrl = String(inputUrl || '').trim();
  if (!cleanUrl) return null;
  if (!/^https?:\/\//i.test(cleanUrl)) cleanUrl = `https://${cleanUrl}`;

  try {
    const res = await fetch(cleanUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) return null;
    const finalUrl = res.url || cleanUrl;
    const rawHtml = await res.text();
    const html = rawHtml.replace(/\\"/g, '"').replace(/\\u0026/g, '&').replace(/\\\//g, '/');

    // 1. Check for Next.js Spotlight Feed items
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
      const media = [
        {
          label: 'HD Video (MP4)',
          quality: 'HD Video',
          type: 'video',
          url: targetItem.videoUrl,
        }
      ];

      const title = targetItem.title || 'Snapchat Spotlight';
      const thumbnail = targetItem.thumbnailUrl || null;
      let author = targetItem.creatorName;
      if (!author && targetItem.href) {
        const seg = targetItem.href.split('/')[1];
        if (seg) author = seg.replace(/^@/, '');
      }
      if (!author) author = 'Snapchat Creator';

      return {
        developer: 'DIRECT_SCRAPER',
        status: true,
        title,
        thumbnail,
        author,
        result: {
          status: true,
          title,
          thumbnail,
          author,
          video: [targetItem.videoUrl],
          media,
        },
        normalized: {
          kind: 'media',
          title,
          thumbnail,
          author,
          media,
        },
      };
    }

    // 2. Fallback: OpenGraph & Video tag metadata
    const ogVideo = html.match(/<meta[^>]*property=["']og:video(?::secure_url)?["'][^>]*content=["']([^"']+)["']/i) ||
                    html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:video(?::secure_url)?["']/i);
    const ogImage = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ||
                    html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:image["']/i);
    const ogTitle = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i) ||
                    html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:title["']/i);
    const twitterCreator = html.match(/<meta[^>]*name=["']twitter:creator["'][^>]*content=["']([^"']+)["']/i);

    if (ogVideo && ogVideo[1]) {
      const videoUrl = ogVideo[1];
      const media = [{ label: 'HD Video', type: 'video', url: videoUrl }];
      const title = ogTitle ? ogTitle[1] : 'Snapchat Media';
      const thumbnail = ogImage ? ogImage[1] : null;
      const author = twitterCreator ? twitterCreator[1].replace(/^@/, '') : 'Snapchat User';

      return {
        developer: 'DIRECT_SCRAPER',
        status: true,
        title,
        thumbnail,
        author,
        result: { status: true, title, thumbnail, author, video: [videoUrl], media },
        normalized: { kind: 'media', title, thumbnail, author, media },
      };
    }

    return null;
  } catch (err) {
    return null;
  }
}

module.exports = {
  isSnapchatUrl,
  expandSnapchatUrl,
  scrapeSnapchatDirectly,
};
