require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const downloaderRoutes = require("./routes/downloader");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const requestLogger = require("./middleware/requestLogger");
const requestTimeout = require("./middleware/requestTimeout");
const securityHeaders = require("./middleware/securityHeaders");

const app = express();
app.set("trust proxy", true);
app.disable("x-powered-by");

// --- Core middleware ---
app.use(requestLogger);
app.use(requestTimeout());
app.use(securityHeaders);
app.use(cors({ origin: process.env.CORS_ORIGIN || "*" }));
app.use(express.json());

// --- Rate limiting (protects the wrapped downloader endpoints from abuse) ---
const limiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
  max: Number(process.env.RATE_LIMIT_MAX) || 30,
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  message: { success: false, error: { message: "Too many requests, please try again shortly.", statusCode: 429 } },
});
app.use("/api", limiter);

// --- Google AdMob app-ads.txt (IAB Standard Root File) ---
app.get(["/app-ads.txt", "/ads.txt"], (req, res) => {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
  return res.send("google.com, pub-9717309889631554, DIRECT, f08c47fec0942fa0\n");
});

// --- Static frontend (simple endpoint tester) ---
// Short maxAge so active development picks up changes reasonably fast,
// while repeat visits within that window skip a full re-fetch. etag stays
// on (express.static default) so a change is still picked up immediately
// even within the cache window via a 304 revalidation.
app.use(
  express.static(path.join(__dirname, "..", "public"), {
    maxAge: "1h",
    etag: true,
  })
);

// --- Dynamic Privacy Policy (Google Play Compliant) ---
const { renderPrivacyPolicyHtml } = require("../vercel-gateway/src/privacyPolicy");
app.get(
  [
    "/privacy",
    "/privacy-policy",
    "/privacy/:platform",
    "/privacy-policy/:platform",
    "/:platform(twitch|kick|instagram|instadownloader|insta-downloader|insta|com\\.instaadownloader\\.app|threads|pinterest|gps-map-camera|gpsmapcamera|gps|qr-scanner|qrscanner|qr|x-saver|xsaver|x|twitter|x-saver-download-twitter-video|tiktok|tiktok-downloader|tiktokvideodownloader|com\\.anihub\\.tiktokdownloader|status-saver|statussaver|statusdownloader|status-video-saver|com\\.wastatusdownloader\\.app|snack-video|snackvideo|snack-video-downloader-hd|snackvideodownloader|com\\.snackvideodownloader\\.hd|facebook|fb|facebook-video-downloader-hd|facebookvideodownloader|fbdownloader|com\\.fbdownloader\\.videodownloaderhd|admob-dashboard|admobdashboard|admob|com\\.anihub\\.admobdashboard)",
  ],
  (req, res) => {
    const slug = req.params.platform || req.query.platform || "twitch";
    const html = renderPrivacyPolicyHtml(slug, req.query);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return res.send(html);
  }
);

// --- Health check ---
app.get("/api/health", (req, res) => {
  res.json({ success: true, status: "ok", uptime: process.uptime() });
});

// --- API routes ---
app.use("/api", downloaderRoutes);

// --- 404 + error handling (must be last) ---
app.use(notFound);
app.use(errorHandler);

module.exports = app;
