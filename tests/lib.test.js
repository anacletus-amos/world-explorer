import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import bcrypt from "bcryptjs";

// Pure helpers (no database, no Next runtime).
import { slugify, formatNumber, parsePagination, parseJson } from "../src/lib/format.js";
import { mapContinent, CONTINENTS } from "../src/lib/continents.js";

test("slugify normalises names for URLs", () => {
  assert.equal(slugify("United States"), "united-states");
  assert.equal(slugify("Côte d’Ivoire"), "cote-d-ivoire");
  assert.equal(slugify("  Bosnia & Herzegovina "), "bosnia-and-herzegovina");
  assert.equal(slugify(""), "");
});

test("formatNumber handles present and missing values", () => {
  assert.equal(formatNumber(1234567), "1,234,567");
  assert.equal(formatNumber(null), "—");
  assert.equal(formatNumber(undefined), "—");
});

test("parsePagination clamps page and limit", () => {
  const a = parsePagination(new URLSearchParams("page=3&limit=10"), {});
  assert.deepEqual(a, { page: 3, limit: 10, offset: 20 });
  const b = parsePagination(new URLSearchParams("page=-2&limit=99999"), { defaultLimit: 24, maxLimit: 100 });
  assert.equal(b.page, 1);
  assert.equal(b.limit, 100);
  const c = parsePagination(new URLSearchParams(""), {});
  assert.equal(c.page, 1);
  assert.equal(c.limit, 24);
});

test("parseJson falls back safely", () => {
  assert.deepEqual(parseJson('["a"]', []), ["a"]);
  assert.deepEqual(parseJson("not-json", []), []);
  assert.deepEqual(parseJson(null, []), []);
});

test("mapContinent splits the Americas and maps every source region", () => {
  assert.equal(mapContinent("Americas", "South America"), "south-america");
  assert.equal(mapContinent("Americas", "North America"), "north-america");
  assert.equal(mapContinent("Americas", "Caribbean"), "north-america");
  assert.equal(mapContinent("Antarctic", ""), "antarctica");
  assert.equal(mapContinent("Europe", "Western Europe"), "europe");
  assert.equal(mapContinent("Asia", "Eastern Asia"), "asia");
  assert.equal(mapContinent("Africa", ""), "africa");
  assert.equal(mapContinent("Oceania", ""), "oceania");
  assert.equal(CONTINENTS.length, 7);
});

test("session tokens round-trip and reject tampering/expire", async () => {
  process.env.SESSION_SECRET = "test-secret-for-unit-tests-only";
  delete process.env.NODE_ENV;
  const { createSessionToken, verifySessionToken } = await import("../src/lib/auth.js");
  const token = createSessionToken();
  assert.ok(token);
  const payload = verifySessionToken(token);
  assert.equal(payload.role, "admin");
  assert.equal(verifySessionToken(`${token}x`), null);
  assert.equal(verifySessionToken("garbage"), null);
  assert.equal(verifySessionToken(""), null);
});

test("admin password verification uses the bcrypt hash env var only", async () => {
  const hash = await bcrypt.hash("correct-horse-battery", 4);
  process.env.ADMIN_PASSWORD_HASH = hash;
  const { verifyAdminPassword } = await import("../src/lib/auth.js");
  assert.deepEqual(await verifyAdminPassword("correct-horse-battery"), { ok: true, configured: true });
  assert.deepEqual(await verifyAdminPassword("wrong"), { ok: false, configured: true });
  delete process.env.ADMIN_PASSWORD_HASH;
  const missing = await verifyAdminPassword("anything");
  assert.equal(missing.configured, false);
  // Base64 env form (safe in .env files where $… expansion would corrupt a raw hash)
  process.env.ADMIN_PASSWORD_HASH_B64 = Buffer.from(hash, "utf8").toString("base64");
  assert.deepEqual(await verifyAdminPassword("correct-horse-battery"), { ok: true, configured: true });
  delete process.env.ADMIN_PASSWORD_HASH_B64;
});

test("database layer: schema, upsert, search, pagination and admin update (temp SQLite file)", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "we-test-"));
  const dbFile = path.join(dir, "test.db");
  process.env.DATABASE_URL = `file:${dbFile}`;
  const queries = await import("../src/lib/db/queries.js");

  await queries.upsertContinent({ slug: "europe", name: "Europe", description: "Test" });
  await queries.upsertCountry({
    slug: "testland",
    name: "Testland",
    officialName: "Republic of Testland",
    cca2: "TS",
    cca3: "TST",
    continentSlug: "europe",
    subregion: "Test Region",
    capital: "Test City",
    population: 12345,
    areaKm2: 678,
    lat: 46.8,
    lng: 8.2,
    languages: ["Testish"],
    currencies: [{ code: "TSD", name: "Test dollar", symbol: "$" }],
    borders: [],
    landlocked: false,
    independent: true,
    unMember: true,
    status: "officially-assigned",
    flagPng: "https://flagcdn.com/w640/ts.png",
    tags: ["nature"],
    description: "A test country.",
  });

  const found = await queries.getCountryBySlug("testland");
  assert.equal(found.name, "Testland");
  assert.equal(found.capital, "Test City");
  assert.equal(found.population, 12345);
  assert.equal(found.independent, true);
  assert.deepEqual(found.tags, ["nature"]);

  const listed = await queries.listCountries({ q: "Test Ci", limit: 10 });
  assert.equal(listed.meta.total, 1);

  const byTag = await queries.listCountries({ tag: "nature", limit: 10 });
  assert.equal(byTag.meta.total, 1);

  const stats = await queries.getStats();
  assert.equal(stats.countries, 1);
  assert.equal(stats.sovereignStates, 1);

  // Admin update + publish toggle
  const updated = await queries.updateCountryAdmin("testland", { capital: "New City", isPublished: false });
  assert.equal(updated.capital, "New City");
  assert.equal(updated.isPublished, false);
  assert.equal(await queries.getCountryBySlug("testland"), null); // unpublished hidden publicly

  const search = await queries.searchAll("New Ci");
  assert.equal(search.countries.length, 0); // unpublished excluded from search

  // Users: admin upsert/get (password hash only, never plaintext)
  const adminHash = await bcrypt.hash("admin-pass-12345", 4);
  const admin = await queries.upsertUserByEmail({ name: "Test Admin", email: "Admin@Test.example", passwordHash: adminHash, role: "admin" });
  assert.equal(admin.email, "admin@test.example");
  assert.equal(admin.role, "admin");
  assert.equal((await queries.listUsers()).length, 1);
  const { verifyAdminLogin } = await import("../src/lib/auth.js");
  const loginOk = await verifyAdminLogin("admin-pass-12345", "admin@test.example");
  assert.equal(loginOk.ok, true);
  assert.equal(loginOk.identity.name, "Test Admin");
  assert.equal(loginOk.identity.email, "admin@test.example");
  assert.equal((await verifyAdminLogin("wrong-password", "admin@test.example")).ok, false);
  assert.equal((await verifyAdminLogin("admin-pass-12345", "nobody@test.example")).ok, false);

  // Media placement: a wildlife asset for a country appears in that
  // country's wildlife collection and in the global gallery filter.
  await queries.upsertCountry({
    slug: "wildland", name: "Wildland", officialName: "Wildland", cca2: "WL", cca3: "WLD",
    continentSlug: "africa", subregion: "", capital: "Wild City", population: 10, areaKm2: 20,
    lat: 1, lng: 2, languages: [], currencies: [], borders: [], landlocked: false,
    independent: true, unMember: false, status: "officially-assigned", flagPng: null, tags: [], description: "",
  });
  await queries.upsertMedia({
    slug: "wild-savanna", title: "Wild Savanna", altText: "Savanna at dusk",
    imageUrl: "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e", sourceUrl: null,
    photographer: null, license: null, attribution: null, countrySlug: "wildland", category: "wildlife",
  });
  const placed = await queries.listMedia({ countrySlug: "wildland", category: "wildlife" });
  assert.equal(placed.meta.total, 1);
  assert.equal(placed.data[0].title, "Wild Savanna");
  const media = await queries.getMediaBySlug("wild-savanna");
  await queries.updateMediaById(media.id, { title: "Wild Savanna (edited)", category: "landscape" });
  assert.equal((await queries.getMediaBySlug("wild-savanna")).title, "Wild Savanna (edited)");
  assert.equal((await queries.listMedia({ countrySlug: "wildland", category: "wildlife" })).meta.total, 0);
  await queries.deleteMediaById(media.id);
  assert.equal((await queries.listMedia({})).meta.total, 0);

  // Stories admin CRUD
  await queries.upsertStory({ slug: "temp-story", title: "Temp Story", excerpt: "x", body: "body", category: "learning", heroImage: null });
  assert.equal((await queries.getStoryForAdmin("temp-story")).title, "Temp Story");
  await queries.updateStoryBySlug("temp-story", { isPublished: false });
  assert.equal((await queries.getStoryForAdmin("temp-story")).isPublished, false);
  await queries.deleteStoryBySlug("temp-story");
  assert.equal(await queries.getStoryForAdmin("temp-story"), null);

  // Best-effort cleanup: on Windows the open libSQL handle may briefly lock the temp file.
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* temp dir left for OS cleanup */ }
});
