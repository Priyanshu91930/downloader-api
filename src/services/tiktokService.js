function isTikTokUrl(input) {
  return /(?:tiktok\.com|douyin\.com|vt\.tiktok\.com|vm\.tiktok\.com)\/\S+/i.test(String(input || ''));
}

async function scrapeTikTokDirectly(inputUrl) {
  let cleanUrl = String(inputUrl || '').trim();
  if (!cleanUrl) return null;
  if (!/^https?:\/\//i.test(cleanUrl)) cleanUrl = `https://${cleanUrl}`;

  // Engine 1: TikWM Direct API (Fastest & No Watermark + Audio + Photo slides)
  try {
    const res = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(cleanUrl)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'application/json',
      },
      signal: AbortSignal.timeout(7000),
    });

    if (res.ok) {
      const json = await res.json();
      if (json && json.code === 0 && json.data) {
        const d = json.data;
        const media = [];

        if (d.hdplay && typeof d.hdplay === 'string') {
          media.push({ label: 'HD Video (No Watermark)', type: 'video', url: d.hdplay });
        }
        if (d.play && typeof d.play === 'string') {
          media.push({ label: d.hdplay ? 'Video (Standard)' : 'Video (No Watermark)', type: 'video', url: d.play });
        }
        if (d.music && typeof d.music === 'string') {
          media.push({ label: 'Audio (MP3 Track)', type: 'audio', url: d.music });
        }
        if (Array.isArray(d.images)) {
          d.images.forEach((img, i) => {
            if (typeof img === 'string' && img.startsWith('http')) {
              media.push({ label: `Photo ${i + 1}`, type: 'image', url: img });
            }
          });
        }

        if (media.length > 0) {
          const title = d.title || 'TikTok Video';
          const thumbnail = d.cover || d.origin_cover || media[0].url;
          const author = d.author?.nickname || d.author?.unique_id || 'TikTok Creator';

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
              video: [d.hdplay, d.play].filter(Boolean),
              audio: d.music ? [d.music] : [],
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
      }
    }
  } catch (err) {}

  // Engine 2: TikMate API Fallback
  try {
    const res = await fetch('https://api.tikmate.app/api/lookup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      body: `url=${encodeURIComponent(cleanUrl)}`,
      signal: AbortSignal.timeout(7000),
    });

    if (res.ok) {
      const d = await res.json();
      if (d && d.token && d.id) {
        const downloadUrl = `https://tikmate.app/download/${d.token}/${d.id}.mp4`;
        const title = d.desc || 'TikTok Video';
        const thumbnail = d.cover || null;
        const author = d.author_name || d.author_id || 'TikTok Creator';
        const media = [{ label: 'Video (No Watermark)', type: 'video', url: downloadUrl }];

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
            video: [downloadUrl],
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
    }
  } catch (err) {}

  return null;
}

module.exports = {
  isTikTokUrl,
  scrapeTikTokDirectly,
};
