/**
 * Live verification for every official tourism URL in src/lib/tourism-resources.js.
 * Only URLs that answer with a 2xx/3xx status are considered verified.
 *
 * Usage: node scripts/verify-tourism-links.mjs
 */
import { TOURISM_RESOURCES, GLOBAL_TOURISM_RESOURCES } from "../src/lib/tourism-resources.js";

const UA = "world-explorer-link-check/2.0 (+link verification)";

async function check(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    let res = await fetch(url, { method: "HEAD", redirect: "follow", signal: controller.signal, headers: { "User-Agent": UA } });
    if (res.status === 405 || res.status === 403 || res.status === 501) {
      res = await fetch(url, { redirect: "follow", signal: controller.signal, headers: { "User-Agent": UA, Range: "bytes=0-2048" } });
      try { await res.body?.cancel(); } catch { /* ignore */ }
    }
    return { ok: res.status >= 200 && res.status < 400, status: res.status, finalUrl: res.url };
  } catch (err) {
    return { ok: false, status: 0, error: err.name === "AbortError" ? "timeout" : err.message };
  } finally {
    clearTimeout(timer);
  }
}

const all = [...TOURISM_RESOURCES, ...GLOBAL_TOURISM_RESOURCES];
const results = [];
const CONCURRENCY = 6;
for (let i = 0; i < all.length; i += CONCURRENCY) {
  const batch = all.slice(i, i + CONCURRENCY);
  const checked = await Promise.all(batch.map(async (entry) => ({ ...entry, ...(await check(entry.url)) })));
  for (const result of checked) {
    results.push(result);
    console.log(`${result.ok ? "OK  " : "FAIL"} ${String(result.status).padStart(3)} ${result.name} <${result.url}>${result.ok && result.finalUrl && result.finalUrl !== result.url ? ` -> ${result.finalUrl}` : ""}`);
  }
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} verified.`);
if (failed.length) {
  console.log("Remove or fix these before seeding:");
  for (const f of failed) console.log(`  - ${f.cca3 || "GLOBAL"} ${f.name}: ${f.url} (${f.error || `HTTP ${f.status}`})`);
  process.exitCode = 1;
}
