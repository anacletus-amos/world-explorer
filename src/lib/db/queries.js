import { ensureSchema } from "./client.js";
import { parseJson, slugify } from "../format.js";
import { CONTINENTS, continentName } from "../continents.js";

function likeContains(value) {
  return `%${String(value).replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
}
const LIKE_ESCAPE = " ESCAPE '\\'";

function countryRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    slug: row.slug,
    name: row.name,
    officialName: row.official_name,
    cca2: row.cca2,
    cca3: row.cca3,
    continentSlug: row.continent_slug,
    continent: continentName(row.continent_slug),
    subregion: row.subregion || "",
    capital: row.capital || "",
    population: row.population === null || row.population === undefined ? null : Number(row.population),
    areaKm2: row.area_km2 === null || row.area_km2 === undefined ? null : Number(row.area_km2),
    lat: row.lat === null || row.lat === undefined ? null : Number(row.lat),
    lng: row.lng === null || row.lng === undefined ? null : Number(row.lng),
    languages: parseJson(row.languages, []),
    currencies: parseJson(row.currencies, []),
    borders: parseJson(row.borders, []),
    landlocked: Number(row.landlocked) === 1,
    independent: Number(row.independent) === 1,
    unMember: Number(row.un_member) === 1,
    status: row.status || "",
    flagPng: row.flag_png || null,
    tags: parseJson(row.tags, []),
    description: row.description || "",
    isPublished: Number(row.is_published) === 1,
  };
}

function mediaRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    slug: row.slug,
    title: row.title,
    altText: row.alt_text || "",
    imageUrl: row.image_url,
    sourceUrl: row.source_url || null,
    photographer: row.photographer || null,
    license: row.license || null,
    attribution: row.attribution || null,
    countrySlug: row.country_slug || null,
    category: row.category || "landscape",
    createdAt: row.created_at || null,
  };
}

function storyRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt || "",
    body: row.body || "",
    category: row.category || "learning",
    heroImage: row.hero_image || null,
    isPublished: Number(row.is_published) === 1,
    createdAt: row.created_at || null,
  };
}

const SORTS = {
  name: "name COLLATE NOCASE ASC",
  name_desc: "name COLLATE NOCASE DESC",
  population_desc: "population IS NULL, population DESC",
  area_desc: "area_km2 IS NULL, area_km2 DESC",
};

export async function listCountries({ q = "", continent = "", tag = "", page = 1, limit = 24, sort = "name", onlyPublished = true } = {}) {
  const db = await ensureSchema();
  const where = [];
  const args = [];
  if (onlyPublished) where.push("is_published = 1");
  if (continent) { where.push("continent_slug = ?"); args.push(continent); }
  if (q) {
    const pattern = likeContains(q);
    where.push(`(name LIKE ?${LIKE_ESCAPE} OR official_name LIKE ?${LIKE_ESCAPE} OR capital LIKE ?${LIKE_ESCAPE})`);
    args.push(pattern, pattern, pattern);
  }
  if (tag) { where.push(`tags LIKE ?${LIKE_ESCAPE}`); args.push(likeContains(`"${tag}"`)); }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRes = await db.execute({ sql: `SELECT COUNT(*) AS n FROM countries ${whereSql}`, args });
  const total = Number(countRes.rows[0]?.n || 0);
  const offset = (page - 1) * limit;
  const res = await db.execute({
    sql: `SELECT * FROM countries ${whereSql} ORDER BY ${SORTS[sort] || SORTS.name} LIMIT ? OFFSET ?`,
    args: [...args, limit, offset],
  });
  return {
    data: res.rows.map(countryRow),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function getCountryBySlug(slug) {
  const db = await ensureSchema();
  const res = await db.execute({ sql: "SELECT * FROM countries WHERE slug = ? AND is_published = 1", args: [slug] });
  return countryRow(res.rows[0]);
}

export async function getCountryForAdmin(slug) {
  const db = await ensureSchema();
  const res = await db.execute({ sql: "SELECT * FROM countries WHERE slug = ?", args: [slug] });
  return countryRow(res.rows[0]);
}

export async function listContinentsWithCounts() {
  const db = await ensureSchema();
  const res = await db.execute({
    sql: `SELECT c.slug, c.name, COUNT(k.id) AS n,
            SUM(CASE WHEN k.independent = 1 THEN 1 ELSE 0 END) AS sovereign
          FROM continents c LEFT JOIN countries k
            ON k.continent_slug = c.slug AND k.is_published = 1
          GROUP BY c.slug, c.name`,
    args: [],
  });
  const bySlug = new Map(res.rows.map((r) => [r.slug, r]));
  return CONTINENTS.map((c) => {
    const row = bySlug.get(c.slug);
    return {
      ...c,
      count: Number(row?.n || 0),
      sovereignCount: Number(row?.sovereign || 0),
    };
  });
}

export async function getStats() {
  const db = await ensureSchema();
  const one = async (sql, args = []) => {
    const r = await db.execute({ sql, args });
    return Number(r.rows[0]?.n || 0);
  };
  return {
    countries: await one("SELECT COUNT(*) AS n FROM countries WHERE is_published = 1"),
    sovereignStates: await one("SELECT COUNT(*) AS n FROM countries WHERE is_published = 1 AND independent = 1"),
    territories: await one("SELECT COUNT(*) AS n FROM countries WHERE is_published = 1 AND independent = 0"),
    continents: await one("SELECT COUNT(*) AS n FROM continents"),
    media: await one("SELECT COUNT(*) AS n FROM media"),
    stories: await one("SELECT COUNT(*) AS n FROM stories WHERE is_published = 1"),
    unpublishedCountries: await one("SELECT COUNT(*) AS n FROM countries WHERE is_published = 0"),
  };
}

export async function listRelatedCountries(country, limit = 6) {
  if (!country) return [];
  const db = await ensureSchema();
  const res = await db.execute({
    sql: "SELECT * FROM countries WHERE is_published = 1 AND continent_slug = ? AND slug != ? ORDER BY population IS NULL, population DESC LIMIT ?",
    args: [country.continentSlug, country.slug, limit],
  });
  return res.rows.map(countryRow);
}

export async function listMedia({ category = "", countrySlug = "", page = 1, limit = 24 } = {}) {
  const db = await ensureSchema();
  const where = [];
  const args = [];
  if (category) { where.push("category = ?"); args.push(category); }
  if (countrySlug) { where.push("country_slug = ?"); args.push(countrySlug); }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRes = await db.execute({ sql: `SELECT COUNT(*) AS n FROM media ${whereSql}`, args });
  const total = Number(countRes.rows[0]?.n || 0);
  const offset = (page - 1) * limit;
  const res = await db.execute({
    sql: `SELECT * FROM media ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
    args: [...args, limit, offset],
  });
  return { data: res.rows.map(mediaRow), meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

export async function listStories({ category = "", page = 1, limit = 12 } = {}) {
  const db = await ensureSchema();
  const where = ["is_published = 1"];
  const args = [];
  if (category) { where.push("category = ?"); args.push(category); }
  const whereSql = `WHERE ${where.join(" AND ")}`;
  const countRes = await db.execute({ sql: `SELECT COUNT(*) AS n FROM stories ${whereSql}`, args });
  const total = Number(countRes.rows[0]?.n || 0);
  const offset = (page - 1) * limit;
  const res = await db.execute({
    sql: `SELECT * FROM stories ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    args: [...args, limit, offset],
  });
  return { data: res.rows.map(storyRow), meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

export async function getStoryBySlug(slug) {
  const db = await ensureSchema();
  const res = await db.execute({ sql: "SELECT * FROM stories WHERE slug = ? AND is_published = 1", args: [slug] });
  return storyRow(res.rows[0]);
}

export async function searchAll(q, { countryLimit = 24 } = {}) {
  const db = await ensureSchema();
  const pattern = likeContains(q);
  const countriesRes = await db.execute({
    sql: `SELECT * FROM countries WHERE is_published = 1 AND (name LIKE ?${LIKE_ESCAPE} OR official_name LIKE ?${LIKE_ESCAPE} OR capital LIKE ?${LIKE_ESCAPE} OR subregion LIKE ?${LIKE_ESCAPE}) ORDER BY name COLLATE NOCASE ASC LIMIT ?`,
    args: [pattern, pattern, pattern, pattern, countryLimit],
  });
  const storiesRes = await db.execute({
    sql: `SELECT * FROM stories WHERE is_published = 1 AND (title LIKE ?${LIKE_ESCAPE} OR excerpt LIKE ?${LIKE_ESCAPE} OR body LIKE ?${LIKE_ESCAPE}) ORDER BY title ASC LIMIT 12`,
    args: [pattern, pattern, pattern],
  });
  const mediaRes = await db.execute({
    sql: `SELECT * FROM media WHERE title LIKE ?${LIKE_ESCAPE} OR category LIKE ?${LIKE_ESCAPE} ORDER BY title ASC LIMIT 12`,
    args: [pattern, pattern],
  });
  return {
    countries: countriesRes.rows.map(countryRow),
    stories: storiesRes.rows.map(storyRow),
    media: mediaRes.rows.map(mediaRow),
  };
}

/* ---------------- Seed / admin writes ---------------- */

export async function upsertContinent(continent) {
  const db = await ensureSchema();
  await db.execute({
    sql: `INSERT INTO continents (slug, name, description) VALUES (?, ?, ?)
          ON CONFLICT(slug) DO UPDATE SET name = excluded.name, description = excluded.description`,
    args: [continent.slug, continent.name, continent.description || ""],
  });
}

export async function upsertCountry(c) {
  const db = await ensureSchema();
  await db.execute({
    sql: `INSERT INTO countries
      (slug, name, official_name, cca2, cca3, continent_slug, subregion, capital, population, area_km2, lat, lng, languages, currencies, borders, landlocked, independent, un_member, status, flag_png, tags, description, is_published)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      ON CONFLICT(slug) DO UPDATE SET
        name = excluded.name, official_name = excluded.official_name, cca2 = excluded.cca2, cca3 = excluded.cca3,
        continent_slug = excluded.continent_slug, subregion = excluded.subregion, capital = excluded.capital,
        population = excluded.population, area_km2 = excluded.area_km2, lat = excluded.lat, lng = excluded.lng,
        languages = excluded.languages, currencies = excluded.currencies, borders = excluded.borders,
        landlocked = excluded.landlocked, independent = excluded.independent, un_member = excluded.un_member,
        status = excluded.status, flag_png = excluded.flag_png, tags = excluded.tags,
        description = excluded.description, updated_at = datetime('now')`,
    args: [
      c.slug, c.name, c.officialName || null, c.cca2 || null, c.cca3 || null, c.continentSlug,
      c.subregion || null, c.capital || null, c.population ?? null, c.areaKm2 ?? null, c.lat ?? null, c.lng ?? null,
      JSON.stringify(c.languages || []), JSON.stringify(c.currencies || []), JSON.stringify(c.borders || []),
      c.landlocked ? 1 : 0, c.independent ? 1 : 0, c.unMember ? 1 : 0, c.status || null, c.flagPng || null,
      JSON.stringify(c.tags || []), c.description || "",
    ],
  });
}

export async function upsertMedia(m) {
  const db = await ensureSchema();
  await db.execute({
    sql: `INSERT INTO media (slug, title, alt_text, image_url, source_url, photographer, license, attribution, country_slug, category)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(slug) DO UPDATE SET title = excluded.title, alt_text = excluded.alt_text, image_url = excluded.image_url,
            source_url = excluded.source_url, photographer = excluded.photographer, license = excluded.license,
            attribution = excluded.attribution, country_slug = excluded.country_slug, category = excluded.category`,
    args: [m.slug, m.title, m.altText || "", m.imageUrl, m.sourceUrl || null, m.photographer || null, m.license || null, m.attribution || null, m.countrySlug || null, m.category || "landscape"],
  });
}

export async function upsertStory(s) {
  const db = await ensureSchema();
  await db.execute({
    sql: `INSERT INTO stories (slug, title, excerpt, body, category, hero_image, is_published)
          VALUES (?, ?, ?, ?, ?, ?, 1)
          ON CONFLICT(slug) DO UPDATE SET title = excluded.title, excerpt = excluded.excerpt, body = excluded.body,
            category = excluded.category, hero_image = excluded.hero_image, updated_at = datetime('now')`,
    args: [s.slug, s.title, s.excerpt || "", s.body || "", s.category || "learning", s.heroImage || null],
  });
}

export async function updateCountryAdmin(slug, patch) {
  const db = await ensureSchema();
  const existing = await getCountryForAdmin(slug);
  if (!existing) return null;
  const next = {
    capital: patch.capital !== undefined ? patch.capital : existing.capital,
    description: patch.description !== undefined ? patch.description : existing.description,
    isPublished: patch.isPublished !== undefined ? (patch.isPublished ? 1 : 0) : (existing.isPublished ? 1 : 0),
  };
  await db.execute({
    sql: "UPDATE countries SET capital = ?, description = ?, is_published = ?, updated_at = datetime('now') WHERE slug = ?",
    args: [next.capital, next.description, next.isPublished, slug],
  });
  return getCountryForAdmin(slug);
}

export async function recordAudit(action, entity, entitySlug, details = "") {
  try {
    const db = await ensureSchema();
    await db.execute({
      sql: "INSERT INTO audit_logs (action, entity, entity_slug, details) VALUES (?, ?, ?, ?)",
      args: [action, entity, entitySlug || null, String(details).slice(0, 500)],
    });
  } catch {
    // Audit failures must never break the underlying admin action response.
  }
}

export async function listAudit(limit = 10) {
  const db = await ensureSchema();
  const res = await db.execute({
    sql: "SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?",
    args: [limit],
  });
  return res.rows.map((r) => ({ id: Number(r.id), action: r.action, entity: r.entity, entitySlug: r.entity_slug, details: r.details, createdAt: r.created_at }));
}

/* ---------------- Users (administrators) ---------------- */

export function userRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role || "admin",
    isActive: Number(row.is_active) === 1,
    createdAt: row.created_at || null,
  };
}

export async function upsertUserByEmail({ name, email, passwordHash, role = "admin" }) {
  const db = await ensureSchema();
  await db.execute({
    sql: `INSERT INTO users (name, email, password_hash, role, is_active)
          VALUES (?, ?, ?, ?, 1)
          ON CONFLICT(email) DO UPDATE SET name = excluded.name, password_hash = excluded.password_hash,
            role = excluded.role, is_active = 1, updated_at = datetime('now')`,
    args: [name, email.toLowerCase(), passwordHash, role],
  });
  return getUserByEmail(email);
}

export async function getUserByEmail(email) {
  const db = await ensureSchema();
  const res = await db.execute({ sql: "SELECT * FROM users WHERE email = ?", args: [String(email || "").toLowerCase()] });
  return userRow(res.rows[0]);
}

export async function listUsers() {
  const db = await ensureSchema();
  const res = await db.execute({ sql: "SELECT * FROM users ORDER BY created_at ASC, id ASC", args: [] });
  return res.rows.map(userRow);
}

/* ---------------- Media administration ---------------- */

export async function getMediaById(id) {
  const db = await ensureSchema();
  const res = await db.execute({ sql: "SELECT * FROM media WHERE id = ?", args: [Number(id)] });
  return mediaRow(res.rows[0]);
}

export async function getMediaBySlug(slug) {
  const db = await ensureSchema();
  const res = await db.execute({ sql: "SELECT * FROM media WHERE slug = ?", args: [slug] });
  return mediaRow(res.rows[0]);
}

export async function listAdminMedia({ q = "", category = "", countrySlug = "", page = 1, limit = 25 } = {}) {
  const db = await ensureSchema();
  const where = [];
  const args = [];
  if (category) { where.push("category = ?"); args.push(category); }
  if (countrySlug) { where.push("country_slug = ?"); args.push(countrySlug); }
  if (q) {
    const pattern = likeContains(q);
    where.push(`(title LIKE ?${LIKE_ESCAPE} OR alt_text LIKE ?${LIKE_ESCAPE})`);
    args.push(pattern, pattern);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRes = await db.execute({ sql: `SELECT COUNT(*) AS n FROM media ${whereSql}`, args });
  const total = Number(countRes.rows[0]?.n || 0);
  const offset = (page - 1) * limit;
  const res = await db.execute({
    sql: `SELECT * FROM media ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
    args: [...args, limit, offset],
  });
  return { data: res.rows.map(mediaRow), meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

export async function updateMediaById(id, patch) {
  const db = await ensureSchema();
  const existing = await getMediaById(id);
  if (!existing) return null;
  const next = {
    title: patch.title !== undefined ? patch.title : existing.title,
    altText: patch.altText !== undefined ? patch.altText : existing.altText,
    imageUrl: patch.imageUrl !== undefined ? patch.imageUrl : existing.imageUrl,
    sourceUrl: patch.sourceUrl !== undefined ? patch.sourceUrl : existing.sourceUrl,
    photographer: patch.photographer !== undefined ? patch.photographer : existing.photographer,
    license: patch.license !== undefined ? patch.license : existing.license,
    attribution: patch.attribution !== undefined ? patch.attribution : existing.attribution,
    countrySlug: patch.countrySlug !== undefined ? patch.countrySlug : existing.countrySlug,
    category: patch.category !== undefined ? patch.category : existing.category,
  };
  await db.execute({
    sql: `UPDATE media SET title = ?, alt_text = ?, image_url = ?, source_url = ?, photographer = ?,
          license = ?, attribution = ?, country_slug = ?, category = ? WHERE id = ?`,
    args: [next.title, next.altText, next.imageUrl, next.sourceUrl || null, next.photographer || null, next.license || null, next.attribution || null, next.countrySlug || null, next.category, Number(id)],
  });
  return getMediaById(id);
}

export async function deleteMediaById(id) {
  const db = await ensureSchema();
  const existing = await getMediaById(id);
  if (!existing) return null;
  await db.execute({ sql: "DELETE FROM media WHERE id = ?", args: [Number(id)] });
  return existing;
}

/* ---------------- Stories administration ---------------- */

export async function getStoryForAdmin(slug) {
  const db = await ensureSchema();
  const res = await db.execute({ sql: "SELECT * FROM stories WHERE slug = ?", args: [slug] });
  return storyRow(res.rows[0]);
}

export async function listAdminStories({ q = "", page = 1, limit = 25 } = {}) {
  const db = await ensureSchema();
  const where = [];
  const args = [];
  if (q) {
    const pattern = likeContains(q);
    where.push(`(title LIKE ?${LIKE_ESCAPE} OR excerpt LIKE ?${LIKE_ESCAPE})`);
    args.push(pattern, pattern);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRes = await db.execute({ sql: `SELECT COUNT(*) AS n FROM stories ${whereSql}`, args });
  const total = Number(countRes.rows[0]?.n || 0);
  const offset = (page - 1) * limit;
  const res = await db.execute({
    sql: `SELECT * FROM stories ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
    args: [...args, limit, offset],
  });
  return { data: res.rows.map(storyRow), meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

export async function updateStoryBySlug(slug, patch) {
  const db = await ensureSchema();
  const existing = await getStoryForAdmin(slug);
  if (!existing) return null;
  const next = {
    title: patch.title !== undefined ? patch.title : existing.title,
    excerpt: patch.excerpt !== undefined ? patch.excerpt : existing.excerpt,
    body: patch.body !== undefined ? patch.body : existing.body,
    category: patch.category !== undefined ? patch.category : existing.category,
    heroImage: patch.heroImage !== undefined ? patch.heroImage : existing.heroImage,
    isPublished: patch.isPublished !== undefined ? (patch.isPublished ? 1 : 0) : (existing.isPublished ? 1 : 0),
  };
  await db.execute({
    sql: "UPDATE stories SET title = ?, excerpt = ?, body = ?, category = ?, hero_image = ?, is_published = ?, updated_at = datetime('now') WHERE slug = ?",
    args: [next.title, next.excerpt, next.body, next.category, next.heroImage || null, next.isPublished, slug],
  });
  return getStoryForAdmin(slug);
}

export async function deleteStoryBySlug(slug) {
  const db = await ensureSchema();
  const existing = await getStoryForAdmin(slug);
  if (!existing) return null;
  await db.execute({ sql: "DELETE FROM stories WHERE slug = ?", args: [slug] });
  return existing;
}

/* ---------------- Country administration (create/delete) ---------------- */

export async function deleteCountryBySlug(slug) {
  const db = await ensureSchema();
  const existing = await getCountryForAdmin(slug);
  if (!existing) return null;
  await db.execute({ sql: "DELETE FROM countries WHERE slug = ?", args: [slug] });
  return existing;
}

export function uniqueSlug(base, taken) {
  let slug = slugify(base) || "record";
  if (!taken.has(slug)) { taken.add(slug); return slug; }
  let i = 2;
  while (taken.has(`${slug}-${i}`)) i += 1;
  const finalSlug = `${slug}-${i}`;
  taken.add(finalSlug);
  return finalSlug;
}
