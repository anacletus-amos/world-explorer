/**
 * Authenticated API integration test for the admin CMS.
 *
 * SAFETY: this creates a temporary administrator and test records, so it
 * refuses to run unless DATABASE_URL points at a throwaway database whose
 * path contains "api-test". Use it against a copied database and a second
 * production server (see the workflow in the delivery notes).
 *
 * Usage:
 *   $env:DATABASE_URL="file:C:/.../we-api-test.db"
 *   node scripts/api-integration-test.mjs http://127.0.0.1:3101
 */
import bcrypt from "bcryptjs";
import { upsertUserByEmail, listAdminMedia } from "../src/lib/db/queries.js";
import { getDb } from "../src/lib/db/client.js";

const base = (process.argv[2] || "http://127.0.0.1:3101").replace(/\/$/, "");
const dbUrl = process.env.DATABASE_URL || "";
if (!dbUrl.includes("api-test")) {
  console.error("Refusing to run: DATABASE_URL must point at a throwaway database whose path contains 'api-test'.");
  process.exit(1);
}

const EMAIL = "integration-admin@world-explorer.test";
const PASSWORD = "integration-test-password-123";
let cookie = "";
let failures = 0;

function check(ok, label, extra = "") {
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${extra ? `  ${extra}` : ""}`);
  return ok;
}

async function request(path, { method = "GET", body, headers = {}, auth = true } = {}) {
  const h = { ...headers };
  if (body !== undefined) h["Content-Type"] = "application/json";
  if (auth && cookie) h.Cookie = cookie;
  const res = await fetch(`${base}${path}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), redirect: "manual" });
  const setCookie = res.headers.getSetCookie?.() || [];
  if (setCookie.length) cookie = setCookie[0].split(";")[0];
  const payload = await res.json().catch(() => ({}));
  return { res, payload };
}

async function waitForServer() {
  for (let i = 0; i < 40; i += 1) {
    try { const r = await fetch(`${base}/`); if (r.status) return; } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Server at ${base} did not become ready.`);
}

await waitForServer();

const hash = await bcrypt.hash(PASSWORD, 6);
await upsertUserByEmail({ name: "Integration Admin", email: EMAIL, passwordHash: hash, role: "admin" });

try {
  const login = await request("/api/v1/auth/login", { method: "POST", auth: false, body: { email: EMAIL, password: PASSWORD } });
  check(login.res.status === 200 && cookie.startsWith("we_admin_session="), "admin login sets a session cookie", `HTTP ${login.res.status}`);

  const stats = await request("/api/v1/admin/stats");
  check(stats.res.status === 200, "authenticated admin stats", `HTTP ${stats.res.status}`);

  const media = await listAdminMedia({ limit: 1 });
  const mediaId = media.data[0]?.id || null;
  check(Boolean(mediaId), "media library has an asset to place");

  let placementId = null;
  if (mediaId) {
    const create = await request("/api/v1/admin/placements", {
      method: "POST",
      body: {
        mediaId, countrySlug: "tanzania", placementLocation: "country_culture",
        pageRoute: "/countries/tanzania/culture", sectionIdentifier: "integration-test", imageRole: "card",
        displayOrder: 99, isGlobal: false, isPublished: true,
      },
    });
    placementId = create.payload?.data?.id || null;
    check(create.res.status === 201 && placementId, "create image placement", `HTTP ${create.res.status}`);

    const patch = await request("/api/v1/admin/placements", { method: "PATCH", body: { id: placementId, displayOrder: 3 } });
    check(patch.res.status === 200 && patch.payload?.data?.displayOrder === 3, "update image placement", `HTTP ${patch.res.status}`);

    const list = await request(`/api/v1/admin/placements?mediaId=${mediaId}`);
    check(list.res.status === 200 && list.payload?.data?.some((p) => p.id === placementId), "placement is listed for the media asset", `HTTP ${list.res.status}`);

    const csrf = await request("/api/v1/admin/placements", {
      method: "POST",
      headers: { Origin: "http://evil.example" },
      body: { mediaId, placementLocation: "global_gallery", pageRoute: "/gallery", sectionIdentifier: "csrf-test" },
    });
    check(csrf.res.status === 403, "cross-origin mutation is refused", `HTTP ${csrf.res.status}`);
  }

  const content = await request("/api/v1/admin/country-content", {
    method: "POST",
    body: { countrySlug: "tanzania", section: "culture", title: "Integration test entry", body: "Temporary test body.", sortOrder: 50, isPublished: true },
  });
  const contentId = content.payload?.data?.id;
  check(content.res.status === 201 && contentId, "create country content", `HTTP ${content.res.status}`);
  if (contentId) {
    const patch = await request("/api/v1/admin/country-content", { method: "PATCH", body: { id: contentId, title: "Integration test entry edited" } });
    check(patch.res.status === 200 && patch.payload?.data?.title === "Integration test entry edited", "update country content", `HTTP ${patch.res.status}`);
    const del = await request(`/api/v1/admin/country-content?id=${contentId}`, { method: "DELETE" });
    check(del.res.status === 200, "delete country content", `HTTP ${del.res.status}`);
  }

  const place = await request("/api/v1/admin/places", {
    method: "POST",
    body: { countrySlug: "tanzania", type: "destination", name: "Integration Test Place", summary: "Temporary.", lat: -2.5, lng: 34.8, isPublished: true },
  });
  const placeId = place.payload?.data?.id;
  check(place.res.status === 201 && placeId, "create destination place", `HTTP ${place.res.status}`);
  if (placeId) {
    const patch = await request("/api/v1/admin/places", { method: "PATCH", body: { id: placeId, summary: "Temporary edited." } });
    check(patch.res.status === 200 && patch.payload?.data?.summary === "Temporary edited.", "update place", `HTTP ${patch.res.status}`);
    const del = await request(`/api/v1/admin/places?id=${placeId}`, { method: "DELETE" });
    check(del.res.status === 200, "delete place", `HTTP ${del.res.status}`);
  }

  const tourism = await request("/api/v1/admin/tourism", {
    method: "POST",
    body: { countrySlug: "tanzania", name: "Integration Test Tourism", url: "https://example.com/integration-test", verificationStatus: "pending", sourceReference: "Integration test only", isPublished: false },
  });
  const tourismId = tourism.payload?.data?.id;
  check(tourism.res.status === 201 && tourismId, "create tourism resource", `HTTP ${tourism.res.status}`);
  if (tourismId) {
    const del = await request(`/api/v1/admin/tourism?id=${tourismId}`, { method: "DELETE" });
    check(del.res.status === 200, "delete tourism resource", `HTTP ${del.res.status}`);
  }

  if (placementId) {
    const del = await request(`/api/v1/admin/placements?id=${placementId}`, { method: "DELETE" });
    check(del.res.status === 200, "delete image placement", `HTTP ${del.res.status}`);
  }

  cookie = "";
  const unauthorized = await request("/api/v1/admin/stats", { auth: false });
  check(unauthorized.res.status === 401, "admin API rejects anonymous requests", `HTTP ${unauthorized.res.status}`);

  const badLogin = await request("/api/v1/auth/login", { method: "POST", auth: false, body: { email: EMAIL, password: "wrong-password" } });
  check(badLogin.res.status === 401, "wrong password is rejected", `HTTP ${badLogin.res.status}`);
} finally {
  // The temp database is discarded; remove the test administrator anyway.
  const db = getDb();
  await db.execute({ sql: "DELETE FROM users WHERE email = ?", args: [EMAIL] }).catch(() => {});
}

console.log(failures ? `\n${failures} checks failed.` : "\nAll authenticated API checks passed.");
if (failures) process.exitCode = 1;
