/**
 * Production cache warm-up (performance).
 *
 * Cold starts are dominated by work that only happens on a first request:
 * route modules (the admin chunk alone took >15 s to load once), on-demand
 * ISR entries, and — most of all — `next/image` variants of remote
 * photographs, each of which costs a 1–4 s fetch from the image host before
 * it can be cached. `register()` must finish before the server accepts
 * connections, so the warm-up is scheduled in the background: it waits for
 * this process's own listener to answer our health check, then fetches the
 * key routes and warms the exact optimizer URLs their HTML references, so
 * the first visitor after a deploy/restart does not pay cold-start latency.
 *
 * Warming is strictly best-effort: every failure is swallowed, nothing is
 * awaited during startup, and the server never depends on it.
 */

const WARM_ROUTES = [
  "/",
  "/countries",
  "/gallery",
  "/admin/login",
  "/countries/afghanistan", // prerendered ISR entry
  "/countries/mexico", // on-demand ISR entry
];
const MAX_IMAGE_URLS = 160;
// Kept deliberately gentle: browsers may be loading images at the same time,
// and a burst of parallel upstream fetches makes the optimizer's upstream
// timeout (and 504s) far more likely.
const CONCURRENCY = 2;
const REQUEST_GAP_MS = 150;
const STARTUP_DELAY_MS = 10000;

export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (process.env.NODE_ENV !== "production") return;
  // Only `next start`/`next dev` set PORT (dev is excluded by NODE_ENV above).
  if (!process.env.PORT) return;
  const timer = setTimeout(() => {
    warm().catch(() => {});
  }, STARTUP_DELAY_MS);
  if (typeof timer.unref === "function") timer.unref();
}

async function fetchWithTimeout(url, ms, options) {
  try {
    return await fetch(url, { ...options, signal: AbortSignal.timeout(ms) });
  } catch {
    return null;
  }
}

/** Confirm the listener on our port really is this application. */
async function probe(origin) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const res = await fetchWithTimeout(`${origin}/api/v1/health`, 5000);
    if (res) {
      const body = await res.json().catch(() => null);
      return Boolean(body && body.status === "ok");
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  return false;
}

async function warm() {
  const origin = `http://127.0.0.1:${process.env.PORT}`;
  if (!(await probe(origin))) return;
  const started = Date.now();

  // 1) Key routes: loads their modules and renders on-demand entries.
  const imageUrls = new Set();
  for (const route of WARM_ROUTES) {
    if (imageUrls.size >= MAX_IMAGE_URLS) break;
    try {
      const res = await fetchWithTimeout(`${origin}${route}`, 30000);
      if (!res || !res.ok) continue;
      const html = await res.text();
      // Every <Image> renders /_next/image?...&amp;... URLs in src/srcset.
      for (const match of html.matchAll(/\/_next\/image\?[^\s"',\\]+/g)) {
        if (imageUrls.size >= MAX_IMAGE_URLS) break;
        imageUrls.add(match[0].replaceAll("&amp;", "&"));
      }
    } catch {
      // route warming is best-effort
    }
  }

  // 2) The exact variants those pages reference, with a browser-like Accept
  //    header so the cached entry matches what real browsers ask for.
  const urls = [...imageUrls];
  let next = 0;
  let warmed = 0;
  async function worker() {
    while (next < urls.length) {
      const url = urls[next];
      next += 1;
      try {
        const res = await fetchWithTimeout(`${origin}${url}`, 30000, {
          headers: { accept: "image/avif,image/webp,*/*" },
        });
        if (res && res.ok) warmed += 1;
        await res?.arrayBuffer?.();
      } catch {
        // best-effort
      }
      await new Promise((resolve) => setTimeout(resolve, REQUEST_GAP_MS));
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`[warm] routes=${WARM_ROUTES.length} imageVariants=${warmed}/${urls.length} cached in ${seconds}s`);
}
