// Vercel Serverless Function: GET /api/rebuild/
//
// Called once a day by the Vercel cron job in vercel.json. It triggers a fresh
// production build through a deploy hook, so that future-dated blog posts
// (hidden at build time by lib/post-visibility.js) go live on their date.
//
// Needs two environment variables (Vercel → Project → Settings → Environment
// Variables). Both are secrets and must never appear in this public repository:
//   CRON_SECRET      Vercel sends it as "Authorization: Bearer <value>" on cron calls.
//   DEPLOY_HOOK_URL  Deploy hook for the main branch.
//
// Safeguards: GET only, secret check (refuses everything when CRON_SECRET is
// not set), and an upstream timeout. The hook URL is never logged or returned.

// The deploy hook can take around 10 seconds to answer, so allow plenty of time.
const UPSTREAM_TIMEOUT_MS = 30000;

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  // Vercel cron jobs always use GET.
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }

  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    console.error("[rebuild] CRON_SECRET is not configured");
  }
  if (!cronSecret || req.headers.authorization !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ ok: false, error: "unauthorized" });
  }

  const deployHookUrl = process.env.DEPLOY_HOOK_URL;
  if (!deployHookUrl) {
    console.error("[rebuild] DEPLOY_HOOK_URL is not configured");
    return res.status(500).json({ ok: false, error: "not_configured" });
  }

  try {
    const upstream = await fetch(deployHookUrl, {
      method: "POST",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (!upstream.ok) {
      console.error(`[rebuild] deploy hook responded ${upstream.status}`);
      return res.status(502).json({ ok: false, error: "upstream_error" });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error(`[rebuild] deploy hook request failed: ${err && err.name}`);
    return res.status(502).json({ ok: false, error: "upstream_unreachable" });
  }
};
