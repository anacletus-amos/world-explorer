/**
 * Verify every media image reference: remote URLs must respond, and local
 * /uploads/ files must exist on disk.
 *
 * Usage: node scripts/verify-media.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { ensureSchema } from "../src/lib/db/client.js";
import { listMedia } from "../src/lib/db/queries.js";
import { uploadsDir, isSafeUploadFilename } from "../src/lib/uploads.js";

const db = await ensureSchema();
const media = await listMedia({ limit: 10000, onlyPublished: false });

async function checkRemote(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    let res = await fetch(url, { method: "HEAD", redirect: "follow", signal: controller.signal, headers: { "User-Agent": "world-explorer-media-check/2.0" } });
    if (res.status === 403 || res.status === 405 || res.status === 501) {
      res = await fetch(url, { redirect: "follow", signal: controller.signal, headers: { "User-Agent": "world-explorer-media-check/2.0", Range: "bytes=0-1024" } });
      try { await res.body?.cancel(); } catch { /* ignore */ }
    }
    return { ok: res.ok, detail: `HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, detail: err.name === "AbortError" ? "timeout" : err.message };
  } finally {
    clearTimeout(timer);
  }
}

function checkLocal(url) {
  const filename = path.basename(url);
  if (!isSafeUploadFilename(filename)) return { ok: false, detail: "unsafe filename" };
  const file = path.join(uploadsDir(), filename);
  return fs.existsSync(file) ? { ok: true, detail: "local file exists" } : { ok: false, detail: "local file missing" };
}

const results = [];
for (let i = 0; i < media.data.length; i += 6) {
  const batch = media.data.slice(i, i + 6);
  const checked = await Promise.all(batch.map(async (m) => ({
    m,
    ...(String(m.imageUrl).startsWith("/uploads/") ? checkLocal(m.imageUrl) : await checkRemote(m.imageUrl)),
  })));
  results.push(...checked);
}

for (const r of results) {
  if (!r.ok) console.log(`FAIL ${r.m.slug}: ${r.m.imageUrl} (${r.detail})`);
}
const broken = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - broken}/${results.length} media image references verified.`);
if (broken) process.exitCode = 1;
