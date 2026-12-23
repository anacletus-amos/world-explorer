/**
 * Production smoke test: checks every important route on a running server,
 * reports status, timing and the Next.js cache header.
 *
 * Usage: node scripts/smoke-test.mjs http://127.0.0.1:3100
 */
const base = (process.argv[2] || "http://127.0.0.1:3100").replace(/\/$/, "");

async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const res = await fetch(`${base}/`, { redirect: "manual" });
      if (res.status) return;
    } catch { /* not ready yet */ }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`Server at ${base} did not become ready.`);
}
await waitForServer();

const COUNTRY = "tanzania";
const routes = [
  ["/", 200, "World Explorer"],
  ["/explore", 200],
  ["/countries", 200],
  ["/countries?continent=africa", 200],
  [`/countries/${COUNTRY}`, 200, "Tanzania"],
  [`/countries/${COUNTRY}/destinations`, 200],
  [`/countries/${COUNTRY}/cities`, 200],
  [`/countries/${COUNTRY}/cities/dodoma`, 200],
  [`/countries/${COUNTRY}/culture`, 200, "Culture"],
  [`/countries/${COUNTRY}/history`, 200],
  [`/countries/${COUNTRY}/attractions`, 200],
  [`/countries/${COUNTRY}/wildlife`, 200],
  [`/countries/${COUNTRY}/nature`, 200],
  [`/countries/${COUNTRY}/food`, 200],
  [`/countries/${COUNTRY}/gallery`, 200],
  [`/countries/${COUNTRY}/travel-guide`, 200, "Official tourism resources"],
  ["/countries/japan", 200, "Japan National Tourism Organization"],
  ["/countries/chad", 200, "not yet verified"],
  ["/gallery", 200, "Global Gallery"],
  ["/gallery?category=wildlife", 200],
  ["/destinations", 200],
  ["/cultures", 200],
  ["/history", 200],
  ["/food", 200],
  ["/stories", 200],
  ["/travel-guide", 200],
  ["/tourism-resources", 200, "Tanzania Tourist Board"],
  ["/about", 200],
  ["/privacy", 200],
  ["/terms", 200],
  ["/search?q=switzerland", 200],
  ["/sitemap.xml", 200],
  ["/robots.txt", 200],
  ["/api/v1/countries?limit=2", 200],
  [`/api/v1/countries/${COUNTRY}`, 200],
  ["/api/v1/continents", 200],
  ["/api/v1/gallery?limit=2", 200],
  ["/api/v1/tourism-resources?limit=2", 200],
  ["/api/v1/admin/stats", 401],
  ["/admin", 307],
  ["/admin/login", 200, "Administrator sign-in"],
  ["/countries/not-a-country", 404],
  [`/countries/${COUNTRY}/not-a-section`, 404],
  ["/uploads/does-not-exist.jpg", 404],
];

function pass(ok, label, extra = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${extra ? `  ${extra}` : ""}`);
  return ok;
}

let failures = 0;
for (const [path, expected, marker] of routes) {
  const url = `${base}${path}`;
  const started = performance.now();
  try {
    const res = await fetch(url, { redirect: "manual", headers: { "User-Agent": "world-explorer-smoke/2.0" } });
    const ms = Math.round(performance.now() - started);
    const cache = res.headers.get("x-nextjs-cache") || "";
    let contentOk = true;
    if (marker) {
      const text = await res.text();
      contentOk = text.includes(marker);
    }
    const ok = res.status === expected && contentOk;
    if (!ok) failures += 1;
    pass(ok, `${String(res.status).padStart(3)} ${path}`, `(${ms} ms${cache ? `, cache ${cache}` : ""})${contentOk ? "" : ` [missing content: ${marker}]`}`);
  } catch (err) {
    failures += 1;
    pass(false, `ERR ${path}`, err.message);
  }
}

// Second hit of a cacheable page should be served from the ISR cache.
const warm = await fetch(`${base}/countries/${COUNTRY}`);
const warmCache = warm.headers.get("x-nextjs-cache") || "";
pass(warm.status === 200, `second hit /countries/${COUNTRY}`, warmCache ? `(cache ${warmCache})` : "(no cache header)");

console.log(`\n${routes.length - failures}/${routes.length} checks passed.`);
if (failures) process.exitCode = 1;
