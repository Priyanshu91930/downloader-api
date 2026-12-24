/**
 * Dynamic Privacy Policy Generator
 * Supports Google Play Store requirements (COPPA, GDPR, Permissions, Disclaimers)
 */

const PLATFORM_CONFIGS = {
  twitch: {
    appName: "Twitch Video Downloader",
    shortName: "Twitch Downloader",
    packageName: "com.twitchvideodownloader.app",
    developerName: "Swadeshi App Studio",
    platformName: "Twitch",
    officialDomain: "twitch.tv",
    contentType: "clips, livestreams, and VODs",
    themeColor: "#9146FF",
    icon: "🟣",
    disclaimer: "This application is an independent third-party tool and is NOT affiliated with, sponsored, authorized, or endorsed by Twitch Interactive, Inc. or Amazon.com, Inc. All trademarks, service marks, and company names are the property of their respective owners.",
    copyrightNotice: "Users are strictly advised to respect content creators' intellectual property. Only download public clips and videos for personal, offline, non-commercial use with permission from the respective content creators.",
  },
  kick: {
    appName: "Kick Video Downloader",
    shortName: "Kick Downloader",
    packageName: "com.kickvideodownloader.app",
    developerName: "Swadeshi App Studio",
    platformName: "Kick",
    officialDomain: "kick.com",
    contentType: "clips, streams, and VODs",
    themeColor: "#53FC18",
    icon: "🟢",
    disclaimer: "This application is an independent utility and is NOT affiliated with, sponsored, or endorsed by Kick Gaming / Kick.com. All trademarks and registered trademarks are the property of their respective owners.",
    copyrightNotice: "Please obtain proper authorization before downloading or distributing content. Downloaded media must strictly be used for personal, offline viewing.",
  },
  instagram: {
    appName: "Insta Downloader",
    shortName: "Insta Downloader",
    packageName: "com.instaadownloader.app",
    developerName: "Swadeshi App Studio",
    platformName: "Instagram",
    officialDomain: "instagram.com",
    contentType: "reels, photos, and stories",
    themeColor: "#E1306C",
    icon: "📸",
    disclaimer: "This application is NOT affiliated with, associated with, or endorsed by Instagram, Meta Platforms, Inc. All trademarks belong to Meta Platforms, Inc.",
    copyrightNotice: "Please respect intellectual property rights. Do not repost or monetize content downloaded using this app without express permission from the copyright owner.",
  },
  threads: {
    appName: "Threads Video Downloader",
    shortName: "Threads Downloader",
    packageName: "com.threadsdownloader.app",
    developerName: "Swadeshi App Studio",
    platformName: "Threads",
    officialDomain: "threads.net",
    contentType: "videos, photos, and posts",
    themeColor: "#000000",
    icon: "🧵",
    disclaimer: "This application is an independent tool and is NOT affiliated with, endorsed by, or sponsored by Threads or Meta Platforms, Inc.",
    copyrightNotice: "Downloaded media must be for personal, offline use only.",
  },
  pinterest: {
    appName: "Pinterest Video Downloader",
    shortName: "Pin Downloader",
    packageName: "com.anihub.pinterestdownloader",
    developerName: "Swadeshi App Studio",
    platformName: "Pinterest",
    officialDomain: "pinterest.com",
    contentType: "pins, ideas, and video clips",
    themeColor: "#BD081C",
    icon: "📌",
    disclaimer: "This application is NOT affiliated with, associated with, or endorsed by Pinterest, Inc. All Pinterest logos and trademarks are the property of Pinterest, Inc.",
    copyrightNotice: "Respect creators' copyrights. Content downloaded through this app must be used in accordance with fair use and copyright laws.",
  },
  gpsmapcamera: {
    type: "camera",
    appName: "GPS Map Camera",
    shortName: "GPS Map Camera",
    packageName: "free.gpsmapcamera.app",
    developerName: "Swadeshi App Studio",
    platformName: "GPS Map Camera",
    officialDomain: "gpsmapcamera",
    contentType: "geotagged photos, videos, and location stamps",
    themeColor: "#004CCB",
    icon: "📍📸",
    disclaimer: "GPS Map Camera is an independent camera and geotagging application developed by Swadeshi App Studio. All photos, videos, and embedded GPS coordinates are processed and stored strictly on your local device.",
    copyrightNotice: "All media, watermarked photos, and video recordings created using GPS Map Camera belong exclusively to the user. We do not claim ownership of or access to your media files.",
  },
  qrscanner: {
    type: "scanner",
    appName: "QR & Barcode Scanner",
    shortName: "QR Scanner",
    packageName: "com.qrscannerbarcodereader.app",
    developerName: "Swadeshi App Studio",
    platformName: "QR & Barcode Scanner",
    officialDomain: "qrscanner",
    contentType: "scanned QR codes, barcodes, and generated codes",
    themeColor: "#00E676",
    icon: "📷🔍",
    disclaimer: "QR & Barcode Scanner is an independent utility application developed by Swadeshi App Studio. All scanning, barcode recognition, and code generation occur 100% locally on your device.",
    copyrightNotice: "All scanned records, history, and generated QR codes belong exclusively to the user. We do not claim ownership of, monitor, or access your scanned content or generated codes.",
  },
  xsaver: {
    appName: "X Saver:Download Twitter Video",
    shortName: "X Saver",
    packageName: "com.xsaver.twittervideodownloader",
    developerName: "Swadeshi App Studio",
    platformName: "X (formerly Twitter)",
    officialDomain: "x.com / twitter.com",
    contentType: "public videos, GIFs, and media posts",
    themeColor: "#1D9BF0",
    icon: "𝕏",
    disclaimer: "X Saver is an independent third-party utility and is NOT affiliated with, authorized, maintained, sponsored, or endorsed by X Corp. or Twitter, Inc. All product names, logos, brands, and registered trademarks belong to their respective owners.",
    copyrightNotice: "Users must respect intellectual property rights and only download publicly available media with proper authorization or fair use rights. Downloaded media must strictly be used for personal, offline, non-commercial viewing. We do not support or condone copyright infringement.",
  },
  tiktok: {
    appName: "TikTok Video Downloader",
    shortName: "TikTok Downloader",
    packageName: "com.anihub.tiktokdownloader",
    developerName: "Swadeshi App Studio",
    platformName: "TikTok",
    officialDomain: "tiktok.com",
    contentType: "short-form videos, audio tracks, and media posts",
    themeColor: "#FE2C55",
    icon: "🎵",
    disclaimer: "TikTok Video Downloader is an independent third-party tool and is NOT affiliated with, sponsored, authorized, or endorsed by TikTok, ByteDance Ltd., or any of their affiliates. All trademarks, service marks, logos, and company names are the property of their respective owners.",
    copyrightNotice: "Users must respect content creators' intellectual property rights. Only download publicly available videos and media for personal, offline, non-commercial use with proper authorization or fair use rights. We strictly discourage and do not condone copyright infringement.",
  },
  statussaver: {
    type: "statussaver",
    appName: "Status Saver - Video Download",
    shortName: "Status Saver",
    packageName: "com.wastatusdownloader.app",
    developerName: "Swadeshi App Studio",
    platformName: "WhatsApp",
    officialDomain: "whatsapp.com",
    contentType: "WhatsApp status videos and images",
    themeColor: "#20C968",
    icon: "💬",
    disclaimer: "Status Saver - Video Download is an independent utility tool and is NOT affiliated with, sponsored, authorized, or endorsed by WhatsApp LLC, Meta Platforms, Inc., or any of their affiliates. All trademarks, service marks, logos, and company names are the property of their respective owners.",
    copyrightNotice: "Users must respect copyright laws and content creators' rights. Only save status media with explicit permission from the original creator. We strictly discourage unauthorized reproduction or redistribution of copyrighted content.",
  },
  snackvideo: {
    appName: "Snack Video Downloader – HD",
    shortName: "Snack Video Downloader",
    packageName: "com.snackvideodownloader.hd",
    developerName: "Swadeshi App Studio",
    platformName: "SnackVideo",
    officialDomain: "snackvideo.com",
    contentType: "short-form videos, clips, and media posts",
    themeColor: "#FF8A00",
    icon: "🍿",
    disclaimer: "Snack Video Downloader – HD is an independent third-party utility and is NOT affiliated with, sponsored, authorized, or endorsed by SnackVideo, Kuaishou Technology, or any of their affiliates. All trademarks, service marks, logos, and company names are the property of their respective owners.",
    copyrightNotice: "Users must respect content creators' intellectual property rights. Only download publicly available videos and media for personal, offline, non-commercial use with proper authorization or fair use rights. We strictly discourage and do not condone copyright infringement.",
  },
  facebook: {
    appName: "Facebook Video Downloader – HD",
    shortName: "FB Video Downloader",
    packageName: "com.fbdownloader.videodownloaderhd",
    developerName: "Swadeshi App Studio",
    platformName: "Facebook",
    officialDomain: "facebook.com",
    contentType: "public videos, reels, and watch clips",
    themeColor: "#1877F2",
    icon: "📘",
    disclaimer: "Facebook Video Downloader – HD is an independent third-party utility and is NOT affiliated with, sponsored, authorized, or endorsed by Facebook, Meta Platforms, Inc., or any of their affiliates. All trademarks, service marks, logos, and company names are the property of their respective owners.",
    copyrightNotice: "Users must respect content creators' intellectual property rights. Only download publicly available videos and reels for personal, offline, non-commercial use with proper authorization or fair use rights. We strictly discourage and do not condone copyright infringement.",
  },
  admobdashboard: {
    appName: "AdMob Dashboard",
    shortName: "AdMob Dashboard",
    packageName: "com.anihub.admobdashboard",
    developerName: "Swadeshi App Studio",
    platformName: "Google AdMob",
    officialDomain: "admob.google.com",
    contentType: "AdMob earnings, impressions, eCPM, and mediation analytics",
    themeColor: "#1A73E8",
    icon: "📊",
    disclaimer: "AdMob Dashboard is an independent analytics client developed by Swadeshi App Studio and is NOT affiliated with, sponsored, authorized, or endorsed by Google LLC or Google AdMob. All Google and AdMob trademarks belong to Google LLC. Your Google OAuth tokens and AdMob reporting data are fetched directly from official Google APIs and stored locally on your device.",
    copyrightNotice: "All analytics reports, exported CSVs, and dashboard configurations belong exclusively to the user. We do not collect, sell, or store your AdMob revenue data on external servers.",
  },
  default: {
    appName: "Universal Video Downloader",
    shortName: "Video Downloader",
    developerName: "Swadeshi App Studio",
    platformName: "Social Media",
    officialDomain: "the respective platform",
    contentType: "public media and videos",
    themeColor: "#6366F1",
    icon: "⚡",
    disclaimer: "This application is an independent utility and is NOT affiliated with, sponsored, or endorsed by any third-party social media platform or company.",
    copyrightNotice: "Users are responsible for ensuring they have the right to access and download media. Always respect copyrights and intellectual property rights.",
  },
};

function getPlatformConfig(slug) {
  if (!slug) return PLATFORM_CONFIGS.default;
  const key = slug.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (
    key === "gps" ||
    key === "gpscamera" ||
    key === "gpsmapcamera" ||
    key === "freegpsmapcameraapp"
  ) {
    return PLATFORM_CONFIGS.gpsmapcamera;
  }
  if (
    key === "qr" ||
    key === "qrscanner" ||
    key === "barcodescanner" ||
    key === "qrbarcodescanner" ||
    key === "comqrscannerbarcodereaderapp"
  ) {
    return PLATFORM_CONFIGS.qrscanner;
  }
  if (
    key === "x" ||
    key === "twitter" ||
    key === "xsaver" ||
    key === "xsaverdownloadtwittervideo" ||
    key === "xvideo" ||
    key === "xvideodownloader" ||
    key === "twitterdownloader" ||
    key === "twittersaver" ||
    key === "comxsavertwittervideodownloader"
  ) {
    return PLATFORM_CONFIGS.xsaver;
  }
  if (
    key === "tiktok" ||
    key === "tiktokdownloader" ||
    key === "tiktokvideodownloader" ||
    key === "tt" ||
    key === "ttdl" ||
    key === "tiktoksaver" ||
    key === "comanihubtiktokdownloader"
  ) {
    return PLATFORM_CONFIGS.tiktok;
  }
  if (
    key === "statussaver" ||
    key === "statusdownloader" ||
    key === "statusvideo" ||
    key === "wastatusdownloader" ||
    key === "statusdl" ||
    key === "statusvideosaver" ||
    key === "statusvideosaver" ||
    key === "comwastatusdownloaderapp"
  ) {
    return PLATFORM_CONFIGS.statussaver;
  }
  if (
    key === "snack" ||
    key === "snackvideo" ||
    key === "snackvideodownloader" ||
    key === "snackvideodownloaderhd" ||
    key === "snackdownloader" ||
    key === "comsnackvideodownloaderhd"
  ) {
    return PLATFORM_CONFIGS.snackvideo;
  }
  if (
    key === "fb" ||
    key === "facebook" ||
    key === "fbdownloader" ||
    key === "facebookdownloader" ||
    key === "facebookvideodownloader" ||
    key === "facebookvideodownloaderhd" ||
    key === "comfbdownloader" ||
    key === "comfbdownloadervideodownloaderhd"
  ) {
    return PLATFORM_CONFIGS.facebook;
  }
  if (
    key === "admob" ||
    key === "admobdashboard" ||
    key === "comanihubadmobdashboard"
  ) {
    return PLATFORM_CONFIGS.admobdashboard;
  }
  if (
    key === "insta" ||
    key === "instagram" ||
    key === "instadownloader" ||
    key === "instagramdownloader" ||
    key === "instaadownloader" ||
    key === "cominstaadownloaderapp"
  ) {
    return PLATFORM_CONFIGS.instagram;
  }
  return PLATFORM_CONFIGS[key] || {
    ...PLATFORM_CONFIGS.default,
    appName: `${slug.charAt(0).toUpperCase() + slug.slice(1)} Downloader`,
    shortName: `${slug.charAt(0).toUpperCase() + slug.slice(1)} Downloader`,
    platformName: slug.charAt(0).toUpperCase() + slug.slice(1),
  };
}

function renderPrivacyPolicyHtml(slug, query = {}) {
  const cfg = getPlatformConfig(slug);
  const appName = query.appName || query.app || cfg.appName;
  const developerName = query.dev || query.developer || query.entity || cfg.developerName || process.env.DEVELOPER_NAME || "Swadeshi App Studio";
  const packageName = query.pkg || query.package || query.appId || cfg.packageName || process.env.PACKAGE_NAME || "";
  const developerEmail = query.email || query.contact || process.env.DEVELOPER_EMAIL || "solankipriyanshu94@gmail.com";
  const updatedDate = "November 2026";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Privacy Policy - ${appName} (${developerName})</title>
  <meta name="description" content="Privacy Policy and Terms of Use for ${appName} by ${developerName} - fully compliant with Google Play Console Developer Policies." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #0b0f19;
      --card: #111827;
      --card-border: #1f2937;
      --accent: ${cfg.themeColor};
      --text-main: #f3f4f6;
      --text-muted: #9ca3af;
      --warning-bg: rgba(245, 158, 11, 0.08);
      --warning-border: #f59e0b;
      --id-bg: rgba(255, 255, 255, 0.03);
      --id-border: rgba(255, 255, 255, 0.08);
      --font-main: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
      --font-mono: "JetBrains Mono", monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg);
      color: var(--text-main);
      font-family: var(--font-main);
      line-height: 1.7;
      padding: 32px 16px 80px;
      -webkit-font-smoothing: antialiased;
    }
    .container {
      max-width: 820px;
      margin: 0 auto;
      background: var(--card);
      border: 1px solid var(--card-border);
      border-radius: 20px;
      padding: clamp(24px, 5vw, 48px);
      box-shadow: 0 20px 40px -15px rgba(0,0,0,0.5);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid var(--card-border);
      color: var(--text-muted);
      font-size: 0.82rem;
      font-weight: 600;
      padding: 6px 14px;
      border-radius: 9999px;
      margin-bottom: 20px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    h1 {
      font-size: clamp(1.8rem, 4vw, 2.4rem);
      font-weight: 800;
      color: #ffffff;
      line-height: 1.25;
      margin-bottom: 8px;
    }
    .meta {
      color: var(--text-muted);
      font-size: 0.9rem;
      margin-bottom: 24px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--card-border);
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      justify-content: space-between;
    }
    .id-card {
      background: var(--id-bg);
      border: 1px solid var(--id-border);
      border-radius: 14px;
      padding: 20px;
      margin-bottom: 28px;
    }
    .id-card-title {
      font-size: 0.85rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--accent);
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .id-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 12px 20px;
      font-size: 0.92rem;
    }
    .id-row {
      display: flex;
      flex-direction: column;
    }
    .id-label {
      color: var(--text-muted);
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 2px;
    }
    .id-value {
      color: #ffffff;
      font-weight: 600;
      word-break: break-all;
    }
    .id-value code {
      font-family: var(--font-mono);
      color: var(--accent);
      font-size: 0.88rem;
    }
    .alert-box {
      background: var(--warning-bg);
      border-left: 4px solid var(--warning-border);
      padding: 16px 20px;
      border-radius: 0 12px 12px 0;
      margin: 28px 0;
    }
    .alert-box strong {
      color: #fbbf24;
      display: block;
      margin-bottom: 6px;
      font-size: 0.95rem;
    }
    .alert-box p {
      color: #d1d5db;
      font-size: 0.9rem;
      line-height: 1.6;
    }
    h2 {
      font-size: 1.3rem;
      font-weight: 700;
      color: #ffffff;
      margin-top: 36px;
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    h2::before {
      content: "";
      display: inline-block;
      width: 4px;
      height: 18px;
      background: var(--accent);
      border-radius: 2px;
    }
    p, li {
      color: #d1d5db;
      font-size: 0.96rem;
      margin-bottom: 14px;
    }
    ul {
      padding-left: 24px;
      margin-bottom: 20px;
    }
    li {
      margin-bottom: 8px;
    }
    .permission-item {
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 12px;
      padding: 14px 18px;
      margin-bottom: 10px;
    }
    .permission-item code {
      font-family: var(--font-mono);
      color: var(--accent);
      font-weight: 600;
      font-size: 0.88rem;
    }
    .footer {
      margin-top: 48px;
      padding-top: 24px;
      border-top: 1px solid var(--card-border);
      text-align: center;
      color: var(--text-muted);
      font-size: 0.85rem;
    }
    .footer a {
      color: var(--accent);
      text-decoration: none;
    }
    .footer a:hover {
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="badge">${cfg.icon} Google Play Developer Policy Compliant</div>
    <h1>Privacy Policy & Terms of Service</h1>
    <div class="meta">
      <span>Application: <strong>${appName}</strong></span>
      <span>Effective Date: <strong>${updatedDate}</strong></span>
    </div>

    <!-- Explicit Google Play Developer & App Identifier Section -->
    <div class="id-card">
      <div class="id-card-title">📋 Google Play Store Listing &amp; Developer Details</div>
      <div class="id-grid">
        <div class="id-row">
          <span class="id-label">Application Title</span>
          <span class="id-value">${appName}</span>
        </div>
        ${packageName ? `
        <div class="id-row">
          <span class="id-label">Package Name (Application ID)</span>
          <span class="id-value"><code>${packageName}</code></span>
        </div>` : ""}
        <div class="id-row">
          <span class="id-label">Developer / Publisher Name</span>
          <span class="id-value">${developerName}</span>
        </div>
        <div class="id-row">
          <span class="id-label">Developer Contact Email</span>
          <span class="id-value"><a href="mailto:${developerEmail}" style="color:var(--accent); text-decoration:none;">${developerEmail}</a></span>
        </div>
      </div>
    </div>

    <!-- Mandatory Third Party Disclaimer for Google Play -->
    <div class="alert-box">
      <strong>⚠️ Non-Affiliation & Copyright Disclaimer</strong>
      <p>${cfg.disclaimer}</p>
    </div>

    <h2>1. Introduction & Publisher Identification</h2>
    <p>
      This Privacy Policy governs the mobile application <strong>${appName}</strong>${packageName ? ` (Package Name: <code>${packageName}</code>)` : ""}, which is developed, published, and maintained by <strong>${developerName}</strong> ("Developer", "we", "our", or "us") on the Google Play Store.
    </p>
    <p>
      We are dedicated to safeguarding your privacy and ensuring transparency regarding our app's operations. This policy explicitly describes how our application operates, our zero-data collection architecture, device permissions, and our adherence to Google Play Developer Program Policies.
    </p>

    ${cfg.type === "scanner" ? `
    <h2>2. Data Collection & Zero-Log Architecture</h2>
    <p>
      <strong>We do NOT collect, store, sell, monetize, or transmit any Personally Identifiable Information (PII), scanned code contents, or scan history.</strong>
    </p>
    <ul>
      <li><strong>100% Local On-Device Processing:</strong> All QR code and barcode recognition, decoding, and parsing occur entirely in real-time on your device using offline image recognition algorithms.</li>
      <li><strong>No Data Transmission:</strong> The contents of the codes you scan (such as Wi-Fi network credentials, website URLs, text messages, vCards, phone numbers, or product codes) are NEVER sent to or stored on our servers.</li>
      <li><strong>No Server or Cloud Database:</strong> We do NOT operate external servers or cloud accounts to log or backup your scans. Your scan history is saved exclusively on your phone's local storage.</li>
      <li><strong>No Account Required:</strong> You can use all features of ${appName} freely without registration, signing in, or providing your name, email, or phone number.</li>
      <li><strong>No Behavioral Tracking:</strong> We do not track what products or links you scan, and we never build advertising or user profiles based on your scans.</li>
    </ul>

    <h2>3. Device Permissions & Prominent Disclosures</h2>
    <p>
      ${appName} requests specific runtime permissions strictly to provide its core code scanning and code generation features. Below is an explicit disclosure of how each permission is used:
    </p>
    
    <div class="permission-item">
      <code>CAMERA</code>
      <p style="margin-top:6px; margin-bottom:4px;">
        <strong>Purpose:</strong> Required to display the live camera viewfinder and detect, scan, and decode QR codes and barcodes in real-time.
      </p>
      <p style="margin-top:4px; margin-bottom:0;">
        <strong>No Photos/Videos Recorded:</strong> Camera frames are processed strictly in temporary device RAM for barcode recognition and discarded immediately. The app does NOT secretly record videos, take unauthorized photos, or access the camera in the background or when the app is closed.
      </p>
    </div>

    <div class="permission-item">
      <code>READ_MEDIA_IMAGES, READ_EXTERNAL_STORAGE &amp; WRITE_EXTERNAL_STORAGE (Photo Library Access)</code>
      <p style="margin-top:6px; margin-bottom:4px;">
        <strong>Scan from Gallery:</strong> Allows you to select an image from your photo library containing a QR code or barcode to decode it offline.
      </p>
      <p style="margin-top:4px; margin-bottom:0;">
        <strong>Save Generated Codes:</strong> Allows you to export and save custom QR codes or barcodes you generate directly into your device's photo gallery. We never read or upload unrelated photos from your gallery.
      </p>
    </div>

    <div class="permission-item">
      <code>FLASHLIGHT</code>
      <p style="margin-top:6px; margin-bottom:0;">
        Allows you to manually toggle your device's camera flashlight / torch to assist in scanning codes in dark or low-light conditions.
      </p>
    </div>

    <div class="permission-item">
      <code>VIBRATE</code>
      <p style="margin-top:6px; margin-bottom:0;">
        Provides an instant tactile haptic feedback vibration when a QR code or barcode is successfully scanned and recognized.
      </p>
    </div>

    <h2>4. Scan History & Data Control</h2>
    <p>${cfg.copyrightNotice}</p>
    <ul>
      <li>Your scan history is stored locally on your device. You can clear individual history records or wipe all history at any time with a single tap in the app settings.</li>
      <li>Uninstalling the app permanently purges all local app data and scan history from your device.</li>
    </ul>
    ` : cfg.type === "camera" ? `
    <h2>2. Data Collection & Privacy-First Philosophy</h2>
    <p>
      <strong>We do NOT collect, store, sell, monetize, or transmit any Personally Identifiable Information (PII), your photos, video recordings, or location history.</strong>
    </p>
    <ul>
      <li><strong>100% On-Device Processing:</strong> All photos, videos, and stamped location watermarks are processed and generated entirely on your device hardware.</li>
      <li><strong>No Server or Cloud Storage:</strong> We do NOT operate remote servers or cloud databases to store, upload, or access your media. Your captures stay strictly on your device.</li>
      <li><strong>No Account Required:</strong> You can use all features of ${appName} without registering, logging in, or providing an email address or personal credentials.</li>
      <li><strong>No Movement or Location Tracking:</strong> We do not build movement trails, travel logs, or user profiles.</li>
    </ul>

    <h2>3. Device Permissions & Prominent Disclosures</h2>
    <p>
      ${appName} requests specific runtime permissions strictly to provide its core photography, video recording, and geotagging functionalities. Below is an explicit disclosure of how each permission is used:
    </p>
    
    <div class="permission-item">
      <code>ACCESS_FINE_LOCATION &amp; ACCESS_COARSE_LOCATION (Prominent Location Disclosure)</code>
      <p style="margin-top:6px; margin-bottom:4px;">
        <strong>Purpose:</strong> Used to access your device's precise (GPS) and approximate location to stamp real-time coordinates (latitude, longitude, altitude), current address, and magnetic compass direction onto your captured photos and videos.
      </p>
      <p style="margin-top:4px; margin-bottom:4px;">
        <strong>No Background Location:</strong> Location data is ONLY accessed when you actively open the camera viewfinder in the foreground. We do <strong>NOT</strong> track or record your location when the app is in the background or closed.
      </p>
      <p style="margin-top:4px; margin-bottom:0;">
        <strong>No Remote Transmission:</strong> Your location coordinates are stamped directly into the image file pixels and metadata locally on your device. We never sell, transmit, or share your location coordinates with any third parties.
      </p>
    </div>

    <div class="permission-item">
      <code>CAMERA</code>
      <p style="margin-top:6px; margin-bottom:0;">
        Required to display the live camera viewfinder, adjust focus, and capture photos or record videos with your selected location and timestamp templates. The camera is never accessed without your direct command or in the background.
      </p>
    </div>

    <div class="permission-item">
      <code>RECORD_AUDIO (Microphone)</code>
      <p style="margin-top:6px; margin-bottom:0;">
        Required solely to record synchronized audio when you choose to record video with sound. Audio is never recorded during photo capture or when the app is idle.
      </p>
    </div>

    <div class="permission-item">
      <code>READ_MEDIA_IMAGES, READ_MEDIA_VIDEO, WRITE_EXTERNAL_STORAGE &amp; READ_EXTERNAL_STORAGE</code>
      <p style="margin-top:6px; margin-bottom:0;">
        Required to save your watermarked photos and videos directly into your device's photo gallery (DCIM / Pictures) and allow you to preview your captured media inside the app.
      </p>
    </div>

    <h2>4. Media Ownership & Copyright Notice</h2>
    <p>${cfg.copyrightNotice}</p>
    <ul>
      <li>All photos, videos, and stamped metadata belong 100% exclusively to you. We claim no ownership, license, or right over your captures.</li>
      <li>Because all media is stored locally in your device gallery, you have full control to edit, share, or permanently delete your files at any time.</li>
    </ul>
    ` : `
    <h2>2. Data Collection & Privacy First Philosophy</h2>
    <p>
      <strong>We do NOT collect, store, sell, monetize, or transmit any Personally Identifiable Information (PII) or user data.</strong>
    </p>
    <ul>
      <li><strong>No Account Required:</strong> You can use all features of the App without registering, logging in, or providing any personal details.</li>
      <li><strong>No Credentials or Cookies:</strong> We never request, read, or store passwords, tokens, cookies, or account credentials.</li>
      <li><strong>No Tracking or Profiling:</strong> We do not track user activity, associate media downloads with device IDs, or build behavioral profiles.</li>
      <li><strong>No Server-Side Media Retention:</strong> Downloaded media is transferred directly to your local device storage and is never retained on our servers.</li>
    </ul>

    <h2>3. Android Permissions & Why We Need Them</h2>
    <p>
      The App requests only the minimum runtime permissions strictly required to provide its core utility functions (saving ${cfg.contentType} locally to your device storage):
    </p>
    
    <div class="permission-item">
      <code>INTERNET &amp; ACCESS_NETWORK_STATE</code>
      <p style="margin-top:6px; margin-bottom:0;">Required to access public media servers, fetch metadata, and download media files initiated directly by you.</p>
    </div>

    <div class="permission-item">
      <code>WRITE_EXTERNAL_STORAGE / READ_MEDIA_VIDEO</code>
      <p style="margin-top:6px; margin-bottom:0;">Required on compatible Android operating systems solely to save downloaded video/audio files directly into your device's Downloads or Gallery directory.</p>
    </div>

    <div class="permission-item">
      <code>FOREGROUND_SERVICE &amp; POST_NOTIFICATIONS</code>
      <p style="margin-top:6px; margin-bottom:0;">Required on Android 13+ to display ongoing download progress in your system notification tray and ensure downloads complete reliably in the background.</p>
    </div>

    <div class="permission-item">
      <code>RECEIVE_BOOT_COMPLETED</code>
      <p style="margin-top:6px; margin-bottom:0;">Allows the app to clean up pending background download tasks or notify you of completed video downloads following a device restart, with zero access to your personal information.</p>
    </div>

    <h2>4. Intellectual Property & Fair Use Policy</h2>
    <p>${cfg.copyrightNotice}</p>
    <ul>
      <li>The App functions solely as a client-side tool to retrieve publicly accessible streams and media files.</li>
      <li>Users are solely responsible for ensuring they possess the right, license, or fair-use authorization to download and store any content.</li>
      <li>We strictly discourage and do not condone the unauthorized downloading, distribution, or re-uploading of copyrighted materials.</li>
    </ul>
    `}

    <h2>5. Third-Party Services & Advertisements</h2>
    <p>
      To support the ongoing maintenance and development of this free application, the App may integrate vetted third-party SDKs (such as Google AdMob). These third-party providers may collect anonymized diagnostics:
    </p>
    <ul>
      <li>Google Mobile Ads (AdMob) - <a href="https://policies.google.com/privacy" target="_blank" rel="noopener" style="color:var(--accent);">Google Privacy Policy</a></li>
      <li>Firebase Crashlytics / Google Play Services (Crash reporting &amp; stability analytics)</li>
    </ul>

    <h2>6. Children's Online Privacy Protection (COPPA)</h2>
    <p>
      Our application is NOT directed to children under the age of 13. We do not knowingly collect or solicit personal information from children under 13. If you believe that a child under 13 has provided us with personal information, please contact us immediately so we can remove it.
    </p>

    <h2>7. Changes to This Privacy Policy</h2>
    <p>
      We may periodically update this Privacy Policy to comply with Google Play Policy updates and legal requirements. Any modifications will take effect immediately upon updating this page.
    </p>

    <h2>8. Developer &amp; Legal Entity Contact Information</h2>
    <p>
      If you have questions, feedback, or inquiries regarding this Privacy Policy, your rights, or the application, please reach out directly:
    </p>
    <p style="margin-bottom: 6px;">
      <strong>Developer / Publisher:</strong> ${developerName}
    </p>
    <p style="margin-bottom: 6px;">
      <strong>Application Title:</strong> ${appName}
    </p>
    ${packageName ? `<p style="margin-bottom: 6px;"><strong>Package Name:</strong> <code>${packageName}</code></p>` : ""}
    <p>
      <strong>Developer Contact Email:</strong> <a href="mailto:${developerEmail}" style="color:var(--accent); font-weight:600;">${developerEmail}</a>
    </p>

    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} ${developerName}. All rights reserved.</p>
      <p style="margin-top: 6px;">Compliant with Google Play Developer Program Policies</p>
    </div>
  </div>
</body>
</html>`;
}

module.exports = {
  PLATFORM_CONFIGS,
  getPlatformConfig,
  renderPrivacyPolicyHtml,
};
