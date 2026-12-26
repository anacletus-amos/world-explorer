import { ensureSchema } from "./client.js";
import { parseJson, slugify } from "../format.js";
import { CONTINENTS, continentName } from "../continents.js";

function likeContains(value) {
  return `%${String(value).replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
}
const LIKE_ESCAPE = " ESCAPE '\\'";

/**
 * A country's hero/card photograph comes ONLY from media explicitly assigned
 * to that country in the database (country_slug match, never a continent
 * stand-in). Hero-role placements win, then country_hero, then display order.
 * Returns null when no verified photo is assigned — the UI then shows an
 * honest placeholder instead of another country's photography.
 */
/**
 * Resolve the hero media id exactly once per country, then join its columns.
 * Selection order (hero role, country_hero placement, display_order, id DESC)
 * is identical to the previous six correlated subqueries — only the repeated
 * scans are eliminated.
 */
function heroMediaIdSubquery() {
  return `(SELECT m.id FROM media m LEFT JOIN media_placements p ON p.media_id = m.id
    WHERE m.country_slug = countries.slug AND m.category <> 'flag' AND m.is_published = 1
    GROUP BY m.id
    ORDER BY MIN(CASE WHEN p.image_role = 'hero' THEN 0 WHEN p.placement_location = 'country_hero' THEN 1 ELSE 2 END) ASC, m.display_order ASC, m.id DESC LIMIT 1)`;
}
const COUNTRY_SELECT = `SELECT countries.*,
    hm.image_url AS hero_image, hm.title AS hero_title, hm.alt_text AS hero_alt,
    hm.photographer AS hero_photographer, hm.license AS hero_license, hm.source_url AS hero_source_url
  FROM countries LEFT JOIN media hm ON hm.id = ${heroMediaIdSubquery()}`;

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
    heroImage: row.hero_image || null,
    heroTitle: row.hero_title || null,
    heroAlt: row.hero_alt || row.hero_title || null,
    heroPhotographer: row.hero_photographer || null,
    heroLicense: row.hero_license || null,
    heroSourceUrl: row.hero_source_url || null,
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
    destinationSlug: row.destination_slug || null,
    citySlug: row.city_slug || null,
    category: row.category || "landscape",
    displayOrder: Number(row.display_order || 0),
    isPublished: row.is_published === undefined ? true : Number(row.is_published) === 1,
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
    countrySlug: row.country_slug || null,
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
  if (onlyPublished) where.push("countries.is_published = 1");
  if (continent) { where.push("countries.continent_slug = ?"); args.push(continent); }
  if (q) {
    const pattern = likeContains(q);
    where.push(`(countries.name LIKE ?${LIKE_ESCAPE} OR countries.official_name LIKE ?${LIKE_ESCAPE} OR countries.capital LIKE ?${LIKE_ESCAPE})`);
    args.push(pattern, pattern, pattern);
  }
  if (tag) { where.push(`countries.tags LIKE ?${LIKE_ESCAPE}`); args.push(likeContains(`"${tag}"`)); }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const offset = (page - 1) * limit;
  const [countRes, res] = await Promise.all([
    db.execute({ sql: `SELECT COUNT(*) AS n FROM countries ${whereSql}`, args }),
    db.execute({
      sql: `${COUNTRY_SELECT} ${whereSql} ORDER BY ${SORTS[sort] || SORTS.name} LIMIT ? OFFSET ?`,
      args: [...args, limit, offset],
    }),
  ]);
  const total = Number(countRes.rows[0]?.n || 0);
  return {
    data: res.rows.map(countryRow),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

/** Lightweight slug/name list for dropdowns (no hero media join). */
export async function listCountryOptions() {
  const db = await ensureSchema();
  const res = await db.execute({
    sql: "SELECT slug, name FROM countries WHERE is_published = 1 ORDER BY name COLLATE NOCASE",
    args: [],
  });
  return res.rows.map((r) => ({ slug: r.slug, name: r.name }));
}

export async function getCountryBySlug(slug) {
  const db = await ensureSchema();
  const res = await db.execute({ sql: `${COUNTRY_SELECT} WHERE countries.slug = ? AND countries.is_published = 1`, args: [slug] });
  return countryRow(res.rows[0]);
}

export async function getCountryForAdmin(slug) {
  const db = await ensureSchema();
  const res = await db.execute({ sql: `${COUNTRY_SELECT} WHERE countries.slug = ?`, args: [slug] });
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
  const counts = [
    "SELECT COUNT(*) AS n FROM countries WHERE is_published = 1",
    "SELECT COUNT(*) AS n FROM countries WHERE is_published = 1 AND independent = 1",
    "SELECT COUNT(*) AS n FROM countries WHERE is_published = 1 AND independent = 0",
    "SELECT COUNT(*) AS n FROM continents",
    "SELECT COUNT(*) AS n FROM media",
    "SELECT COUNT(*) AS n FROM stories WHERE is_published = 1",
    "SELECT COUNT(*) AS n FROM countries WHERE is_published = 0",
    "SELECT COUNT(*) AS n FROM places",
    "SELECT COUNT(*) AS n FROM country_sections",
    "SELECT COUNT(*) AS n FROM media_placements",
    "SELECT COUNT(*) AS n FROM tourism_resources WHERE is_published = 1",
  ];
  const rows = await Promise.all(counts.map((sql) => db.execute({ sql, args: [] })));
  const [countries, sovereignStates, territories, continents, media, stories, unpublishedCountries, places, sections, placements, tourismResources] =
    rows.map((r) => Number(r.rows[0]?.n || 0));
  return {
    countries, sovereignStates, territories, continents, media, stories,
    unpublishedCountries, places, sections, placements, tourismResources,
  };
}

export async function listRelatedCountries(country, limit = 6) {
  if (!country) return [];
  const db = await ensureSchema();
  const res = await db.execute({
    sql: `${COUNTRY_SELECT} WHERE countries.is_published = 1 AND countries.continent_slug = ? AND countries.slug != ? ORDER BY countries.population IS NULL, countries.population DESC LIMIT ?`,
    args: [country.continentSlug, country.slug, limit],
  });
  return res.rows.map(countryRow);
}

export async function listMedia({ category = "", countrySlug = "", q = "", page = 1, limit = 24, onlyPublished = true } = {}) {
  const db = await ensureSchema();
  const where = [];
  const args = [];
  if (onlyPublished) where.push("is_published = 1");
  if (category) { where.push("category = ?"); args.push(category); }
  if (countrySlug) { where.push("country_slug = ?"); args.push(countrySlug); }
  if (q) {
    const pattern = likeContains(q);
    where.push(`(title LIKE ?${LIKE_ESCAPE} OR alt_text LIKE ?${LIKE_ESCAPE})`);
    args.push(pattern, pattern);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const offset = (page - 1) * limit;
  const [countRes, res] = await Promise.all([
    db.execute({ sql: `SELECT COUNT(*) AS n FROM media ${whereSql}`, args }),
    db.execute({
      sql: `SELECT * FROM media ${whereSql} ORDER BY display_order ASC, id DESC LIMIT ? OFFSET ?`,
      args: [...args, limit, offset],
    }),
  ]);
  const total = Number(countRes.rows[0]?.n || 0);
  return { data: res.rows.map(mediaRow), meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

export async function listStories({ category = "", page = 1, limit = 12 } = {}) {
  const db = await ensureSchema();
  const where = ["is_published = 1"];
  const args = [];
  if (category) { where.push("category = ?"); args.push(category); }
  const whereSql = `WHERE ${where.join(" AND ")}`;
  const offset = (page - 1) * limit;
  const [countRes, res] = await Promise.all([
    db.execute({ sql: `SELECT COUNT(*) AS n FROM stories ${whereSql}`, args }),
    db.execute({
      sql: `SELECT * FROM stories ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      args: [...args, limit, offset],
    }),
  ]);
  const total = Number(countRes.rows[0]?.n || 0);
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
  const [countriesRes, storiesRes, mediaRes] = await Promise.all([
    db.execute({
      sql: `${COUNTRY_SELECT} WHERE countries.is_published = 1 AND (countries.name LIKE ?${LIKE_ESCAPE} OR countries.official_name LIKE ?${LIKE_ESCAPE} OR countries.capital LIKE ?${LIKE_ESCAPE} OR countries.subregion LIKE ?${LIKE_ESCAPE}) ORDER BY countries.name COLLATE NOCASE ASC LIMIT ?`,
      args: [pattern, pattern, pattern, pattern, countryLimit],
    }),
    db.execute({
      sql: `SELECT * FROM stories WHERE is_published = 1 AND (title LIKE ?${LIKE_ESCAPE} OR excerpt LIKE ?${LIKE_ESCAPE} OR body LIKE ?${LIKE_ESCAPE}) ORDER BY title ASC LIMIT 12`,
      args: [pattern, pattern, pattern],
    }),
    db.execute({
      sql: `SELECT * FROM media WHERE title LIKE ?${LIKE_ESCAPE} OR category LIKE ?${LIKE_ESCAPE} ORDER BY title ASC LIMIT 12`,
      args: [pattern, pattern],
    }),
  ]);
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
    sql: `INSERT INTO media (slug, title, alt_text, image_url, source_url, photographer, license, attribution, country_slug, category, destination_slug, city_slug, display_order, is_published)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(slug) DO UPDATE SET title = excluded.title, alt_text = excluded.alt_text, image_url = excluded.image_url,
            source_url = excluded.source_url, photographer = excluded.photographer, license = excluded.license,
            attribution = excluded.attribution, country_slug = excluded.country_slug, category = excluded.category,
            destination_slug = excluded.destination_slug, city_slug = excluded.city_slug, display_order = excluded.display_order`,
    args: [
      m.slug, m.title, m.altText || "", m.imageUrl, m.sourceUrl || null, m.photographer || null,
      m.license || null, m.attribution || null, m.countrySlug || null, m.category || "landscape",
      m.destinationSlug || null, m.citySlug || null, Number(m.displayOrder || 0), m.isPublished === false ? 0 : 1,
    ],
  });
  const saved = await getMediaBySlug(m.slug);
  if (saved) await ensureAutoPlacements(saved);
  return saved;
}

export async function upsertStory(s) {
  const db = await ensureSchema();
  await db.execute({
    sql: `INSERT INTO stories (slug, title, excerpt, body, category, hero_image, country_slug, is_published)
          VALUES (?, ?, ?, ?, ?, ?, ?, 1)
          ON CONFLICT(slug) DO UPDATE SET title = excluded.title, excerpt = excluded.excerpt, body = excluded.body,
            category = excluded.category, hero_image = excluded.hero_image, country_slug = excluded.country_slug, updated_at = datetime('now')`,
    args: [s.slug, s.title, s.excerpt || "", s.body || "", s.category || "learning", s.heroImage || null, s.countrySlug || null],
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

export async function recordAudit(action, entity, entitySlug, details = "", actor = null) {
  try {
    let resolvedActor = actor;
    if (!resolvedActor) {
      try {
        const { getSession, actorFrom } = await import("../auth.js");
        resolvedActor = actorFrom(await getSession());
      } catch {
        // Outside a Next request (scripts/tests) there is no session to read.
      }
    }
    const db = await ensureSchema();
    await db.execute({
      sql: "INSERT INTO audit_logs (action, entity, entity_slug, details, actor) VALUES (?, ?, ?, ?, ?)",
      args: [action, entity, entitySlug || null, String(details).slice(0, 500), resolvedActor ? String(resolvedActor).slice(0, 200) : null],
    });
  } catch (err) {
    // Audit failures must never break the underlying admin action response,
    // but they must be visible in server logs.
    console.error("[audit] could not record action:", action, err?.message || err);
  }
}

export async function listAudit(limit = 10) {
  const db = await ensureSchema();
  const res = await db.execute({
    sql: "SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?",
    args: [limit],
  });
  return res.rows.map((r) => ({ id: Number(r.id), action: r.action, entity: r.entity, entitySlug: r.entity_slug, details: r.details, actor: r.actor || null, createdAt: r.created_at }));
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
  const offset = (page - 1) * limit;
  const [countRes, res] = await Promise.all([
    db.execute({ sql: `SELECT COUNT(*) AS n FROM media ${whereSql}`, args }),
    db.execute({
      sql: `SELECT * FROM media ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
      args: [...args, limit, offset],
    }),
  ]);
  const total = Number(countRes.rows[0]?.n || 0);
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
    destinationSlug: patch.destinationSlug !== undefined ? patch.destinationSlug : existing.destinationSlug,
    citySlug: patch.citySlug !== undefined ? patch.citySlug : existing.citySlug,
    displayOrder: patch.displayOrder !== undefined ? Number(patch.displayOrder) : existing.displayOrder,
    isPublished: patch.isPublished !== undefined ? (patch.isPublished ? 1 : 0) : (existing.isPublished ? 1 : 0),
  };
  await db.execute({
    sql: `UPDATE media SET title = ?, alt_text = ?, image_url = ?, source_url = ?, photographer = ?,
          license = ?, attribution = ?, country_slug = ?, category = ?, destination_slug = ?, city_slug = ?,
          display_order = ?, is_published = ? WHERE id = ?`,
    args: [next.title, next.altText, next.imageUrl, next.sourceUrl || null, next.photographer || null, next.license || null,
      next.attribution || null, next.countrySlug || null, next.category, next.destinationSlug || null, next.citySlug || null,
      next.displayOrder, next.isPublished, Number(id)],
  });
  const updated = await getMediaById(id);
  if (updated && (existing.countrySlug !== updated.countrySlug || existing.category !== updated.category)) {
    await syncAutoPlacements(updated);
  }
  return updated;
}

/** Where an image is used. Returned before deletion so the admin can decide safely. */
export async function getMediaUsage(id) {
  const db = await ensureSchema();
  const res = await db.execute({
    sql: `SELECT p.*, m.title, m.image_url FROM media_placements p JOIN media m ON m.id = p.media_id
          WHERE p.media_id = ? ORDER BY p.is_global DESC, p.country_slug, p.display_order, p.id`,
    args: [Number(id)],
  });
  const placements = res.rows.map(placementRow);
  const sameUrl = await countMediaWithSameImage(placements[0]?.mediaImageUrl || "");
  return {
    placements,
    total: placements.length,
    published: placements.filter((p) => p.isPublished).length,
    countries: [...new Set(placements.map((p) => p.countrySlug).filter(Boolean))],
    global: placements.some((p) => p.isGlobal),
    otherMediaWithSameUrl: Math.max(0, sameUrl - 1),
  };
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
  const offset = (page - 1) * limit;
  const [countRes, res] = await Promise.all([
    db.execute({ sql: `SELECT COUNT(*) AS n FROM stories ${whereSql}`, args }),
    db.execute({
      sql: `SELECT * FROM stories ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
      args: [...args, limit, offset],
    }),
  ]);
  const total = Number(countRes.rows[0]?.n || 0);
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
    countrySlug: patch.countrySlug !== undefined ? patch.countrySlug : existing.countrySlug,
    isPublished: patch.isPublished !== undefined ? (patch.isPublished ? 1 : 0) : (existing.isPublished ? 1 : 0),
  };
  await db.execute({
    sql: "UPDATE stories SET title = ?, excerpt = ?, body = ?, category = ?, hero_image = ?, country_slug = ?, is_published = ?, updated_at = datetime('now') WHERE slug = ?",
    args: [next.title, next.excerpt, next.body, next.category, next.heroImage || null, next.countrySlug || null, next.isPublished, slug],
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

/** Count everything that references a country before a destructive delete. */
export async function getCountryUsage(slug) {
  const db = await ensureSchema();
  const counts = [
    "SELECT COUNT(*) AS n FROM media WHERE country_slug = ?",
    "SELECT COUNT(*) AS n FROM media_placements WHERE country_slug = ?",
    "SELECT COUNT(*) AS n FROM places WHERE country_slug = ?",
    "SELECT COUNT(*) AS n FROM country_sections WHERE country_slug = ?",
    "SELECT COUNT(*) AS n FROM stories WHERE country_slug = ?",
    "SELECT COUNT(*) AS n FROM tourism_resources WHERE country_slug = ?",
  ];
  const rows = await Promise.all(counts.map((sql) => db.execute({ sql, args: [slug] })));
  const [media, placements, places, sections, stories, tourism] = rows.map((r) => Number(r.rows[0]?.n || 0));
  return { media, placements, places, sections, stories, tourism };
}

/**
 * Explicit, confirmed removal of a country and its country-scoped content.
 * Media files are preserved: their country association is cleared instead of
 * deleting the asset, and global gallery placements are kept.
 */
export async function deleteCountryCascade(slug) {
  const db = await ensureSchema();
  const existing = await getCountryForAdmin(slug);
  if (!existing) return null;
  const tx = await db.transaction("write");
  try {
    await tx.execute({ sql: "DELETE FROM media_placements WHERE country_slug = ?", args: [slug] });
    await tx.execute({ sql: "UPDATE media SET country_slug = NULL WHERE country_slug = ?", args: [slug] });
    await tx.execute({ sql: "DELETE FROM country_sections WHERE country_slug = ?", args: [slug] });
    await tx.execute({ sql: "DELETE FROM places WHERE country_slug = ?", args: [slug] });
    await tx.execute({ sql: "DELETE FROM tourism_resources WHERE country_slug = ?", args: [slug] });
    await tx.execute({ sql: "UPDATE stories SET country_slug = NULL WHERE country_slug = ?", args: [slug] });
    await tx.execute({ sql: "DELETE FROM countries WHERE slug = ?", args: [slug] });
    await tx.commit();
    return existing;
  } catch (err) {
    try { await tx.rollback(); } catch { /* already closed */ }
    throw err;
  }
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

/* ================================================================
   Country content, places, media placements, galleries & tourism
   ================================================================ */

function placeRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    countrySlug: row.country_slug,
    type: row.type,
    slug: row.slug,
    name: row.name,
    summary: row.summary || "",
    description: row.description || "",
    lat: row.lat === null || row.lat === undefined ? null : Number(row.lat),
    lng: row.lng === null || row.lng === undefined ? null : Number(row.lng),
    isFeatured: Number(row.is_featured) === 1,
    isPublished: Number(row.is_published) === 1,
    sortOrder: Number(row.sort_order || 0),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function sectionRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    countrySlug: row.country_slug,
    section: row.section,
    title: row.title,
    body: row.body || "",
    mediaId: row.media_id === null || row.media_id === undefined ? null : Number(row.media_id),
    sortOrder: Number(row.sort_order || 0),
    isPublished: Number(row.is_published) === 1,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function placementRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    mediaId: Number(row.media_id),
    countrySlug: row.country_slug || null,
    placeId: row.place_id === null || row.place_id === undefined ? null : Number(row.place_id),
    category: row.category || "",
    placementLocation: row.placement_location,
    pageRoute: row.page_route || "",
    sectionIdentifier: row.section_identifier || "",
    imageRole: row.image_role || "gallery",
    displayOrder: Number(row.display_order || 0),
    isGlobal: Number(row.is_global) === 1,
    isPublished: Number(row.is_published) === 1,
    isAuto: Number(row.is_auto) === 1,
    createdAt: row.created_at || null,
    mediaTitle: row.media_title || null,
    mediaImageUrl: row.media_image_url || row.image_url || null,
  };
}

function tourismRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    countrySlug: row.country_slug || null,
    countryName: row.country_name || null,
    continentSlug: row.continent_slug || null,
    scope: row.scope || "country",
    name: row.name,
    url: row.url,
    sourceReference: row.source_reference || null,
    verificationStatus: row.verification_status || "unverified",
    lastVerifiedAt: row.last_verified_at || null,
    isPublished: Number(row.is_published) === 1,
    sortOrder: Number(row.sort_order || 0),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

/* ---------------- Country editorial sections ---------------- */

export async function listCountrySections(countrySlug, { section = "", onlyPublished = true, limit = 100 } = {}) {
  const db = await ensureSchema();
  const where = ["country_slug = ?"];
  const args = [countrySlug];
  if (section) { where.push("section = ?"); args.push(section); }
  if (onlyPublished) where.push("is_published = 1");
  const res = await db.execute({
    sql: `SELECT * FROM country_sections WHERE ${where.join(" AND ")} ORDER BY section, sort_order, id LIMIT ?`,
    args: [...args, limit],
  });
  return res.rows.map(sectionRow);
}

export async function getCountrySectionById(id) {
  const db = await ensureSchema();
  const res = await db.execute({ sql: "SELECT * FROM country_sections WHERE id = ?", args: [Number(id)] });
  return sectionRow(res.rows[0]);
}

export async function createCountrySection(input) {
  const db = await ensureSchema();
  const res = await db.execute({
    sql: `INSERT INTO country_sections (country_slug, section, title, body, media_id, sort_order, is_published)
          VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    args: [input.countrySlug, input.section, input.title, input.body || "", input.mediaId ?? null, Number(input.sortOrder || 0), input.isPublished === false ? 0 : 1],
  });
  return getCountrySectionById(res.rows[0]?.id);
}

export async function updateCountrySection(id, patch) {
  const db = await ensureSchema();
  const existing = await getCountrySectionById(id);
  if (!existing) return null;
  const next = {
    section: patch.section !== undefined ? patch.section : existing.section,
    title: patch.title !== undefined ? patch.title : existing.title,
    body: patch.body !== undefined ? patch.body : existing.body,
    mediaId: patch.mediaId !== undefined ? patch.mediaId : existing.mediaId,
    sortOrder: patch.sortOrder !== undefined ? Number(patch.sortOrder) : existing.sortOrder,
    isPublished: patch.isPublished !== undefined ? (patch.isPublished ? 1 : 0) : (existing.isPublished ? 1 : 0),
  };
  await db.execute({
    sql: `UPDATE country_sections SET section = ?, title = ?, body = ?, media_id = ?, sort_order = ?, is_published = ?, updated_at = datetime('now') WHERE id = ?`,
    args: [next.section, next.title, next.body, next.mediaId ?? null, next.sortOrder, next.isPublished, Number(id)],
  });
  return getCountrySectionById(id);
}

export async function deleteCountrySection(id) {
  const db = await ensureSchema();
  const existing = await getCountrySectionById(id);
  if (!existing) return null;
  await db.execute({ sql: "DELETE FROM country_sections WHERE id = ?", args: [Number(id)] });
  return existing;
}

/* ---------------- Places (destinations, cities, attractions) ---------------- */

export async function listPlaces({ countrySlug = "", type = "", q = "", onlyPublished = true, page = 1, limit = 100 } = {}) {
  const db = await ensureSchema();
  const where = [];
  const args = [];
  if (countrySlug) { where.push("country_slug = ?"); args.push(countrySlug); }
  if (type) { where.push("type = ?"); args.push(type); }
  if (onlyPublished) where.push("is_published = 1");
  if (q) {
    const pattern = likeContains(q);
    where.push(`(name LIKE ?${LIKE_ESCAPE} OR summary LIKE ?${LIKE_ESCAPE})`);
    args.push(pattern, pattern);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const [countRes, res] = await Promise.all([
    db.execute({ sql: `SELECT COUNT(*) AS n FROM places ${whereSql}`, args }),
    db.execute({
      sql: `SELECT * FROM places ${whereSql} ORDER BY is_featured DESC, sort_order ASC, name COLLATE NOCASE ASC LIMIT ? OFFSET ?`,
      args: [...args, limit, (page - 1) * limit],
    }),
  ]);
  const total = Number(countRes.rows[0]?.n || 0);
  return { data: res.rows.map(placeRow), meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

export async function getPlace(countrySlug, type, slug, { onlyPublished = true } = {}) {
  const db = await ensureSchema();
  const res = await db.execute({
    sql: `SELECT * FROM places WHERE country_slug = ? AND type = ? AND slug = ?${onlyPublished ? " AND is_published = 1" : ""}`,
    args: [countrySlug, type, slug],
  });
  return placeRow(res.rows[0]);
}

export async function getPlaceById(id) {
  const db = await ensureSchema();
  const res = await db.execute({ sql: "SELECT * FROM places WHERE id = ?", args: [Number(id)] });
  return placeRow(res.rows[0]);
}

export async function createPlace(input) {
  const db = await ensureSchema();
  const res = await db.execute({
    sql: `INSERT INTO places (country_slug, type, slug, name, summary, description, lat, lng, is_featured, is_published, sort_order)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    args: [
      input.countrySlug, input.type, input.slug, input.name, input.summary || "", input.description || "",
      input.lat ?? null, input.lng ?? null, input.isFeatured ? 1 : 0, input.isPublished === false ? 0 : 1, Number(input.sortOrder || 0),
    ],
  });
  return getPlaceById(res.rows[0]?.id);
}

export async function updatePlace(id, patch) {
  const db = await ensureSchema();
  const existing = await getPlaceById(id);
  if (!existing) return null;
  const next = {
    name: patch.name !== undefined ? patch.name : existing.name,
    summary: patch.summary !== undefined ? patch.summary : existing.summary,
    description: patch.description !== undefined ? patch.description : existing.description,
    lat: patch.lat !== undefined ? patch.lat : existing.lat,
    lng: patch.lng !== undefined ? patch.lng : existing.lng,
    isFeatured: patch.isFeatured !== undefined ? (patch.isFeatured ? 1 : 0) : (existing.isFeatured ? 1 : 0),
    isPublished: patch.isPublished !== undefined ? (patch.isPublished ? 1 : 0) : (existing.isPublished ? 1 : 0),
    sortOrder: patch.sortOrder !== undefined ? Number(patch.sortOrder) : existing.sortOrder,
  };
  await db.execute({
    sql: `UPDATE places SET name = ?, summary = ?, description = ?, lat = ?, lng = ?, is_featured = ?, is_published = ?, sort_order = ?, updated_at = datetime('now') WHERE id = ?`,
    args: [next.name, next.summary, next.description, next.lat ?? null, next.lng ?? null, next.isFeatured, next.isPublished, next.sortOrder, Number(id)],
  });
  return getPlaceById(id);
}

export async function deletePlace(id) {
  const db = await ensureSchema();
  const existing = await getPlaceById(id);
  if (!existing) return null;
  await db.execute({ sql: "DELETE FROM places WHERE id = ?", args: [Number(id)] });
  return existing;
}

/* ---------------- Media placements ---------------- */

export async function listPlacements({ mediaId = null, mediaIds = null, countrySlug = "", placementLocation = "", globalOnly = false, publishedOnly = false, limit = 500 } = {}) {
  const db = await ensureSchema();
  const where = [];
  const args = [];
  if (mediaId !== null) { where.push("p.media_id = ?"); args.push(Number(mediaId)); }
  if (Array.isArray(mediaIds) && mediaIds.length) {
    where.push(`p.media_id IN (${mediaIds.map(() => "?").join(", ")})`);
    args.push(...mediaIds.map(Number));
  }
  if (countrySlug) { where.push("p.country_slug = ?"); args.push(countrySlug); }
  if (placementLocation) { where.push("p.placement_location = ?"); args.push(placementLocation); }
  if (globalOnly) where.push("p.is_global = 1");
  if (publishedOnly) where.push("p.is_published = 1");
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const res = await db.execute({
    sql: `SELECT p.*, m.title AS media_title, m.image_url AS media_image_url
          FROM media_placements p JOIN media m ON m.id = p.media_id
          ${whereSql} ORDER BY p.is_global DESC, p.country_slug, p.display_order, p.id LIMIT ?`,
    args: [...args, limit],
  });
  return res.rows.map(placementRow);
}

export async function getPlacementById(id) {
  const db = await ensureSchema();
  const res = await db.execute({
    sql: `SELECT p.*, m.title AS media_title, m.image_url AS media_image_url
          FROM media_placements p JOIN media m ON m.id = p.media_id WHERE p.id = ?`,
    args: [Number(id)],
  });
  return placementRow(res.rows[0]);
}

export async function createPlacement(input) {
  const db = await ensureSchema();
  const res = await db.execute({
    sql: `INSERT INTO media_placements
      (media_id, country_slug, place_id, category, placement_location, page_route, section_identifier, image_role, display_order, is_global, is_published, is_auto)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0) RETURNING id`,
    args: [
      Number(input.mediaId), input.countrySlug || null, input.placeId ?? null, input.category || "",
      input.placementLocation, input.pageRoute || "", input.sectionIdentifier || "", input.imageRole || "gallery",
      Number(input.displayOrder || 0), input.isGlobal ? 1 : 0, input.isPublished === false ? 0 : 1,
    ],
  });
  return getPlacementById(res.rows[0]?.id);
}

export async function updatePlacement(id, patch) {
  const db = await ensureSchema();
  const existing = await getPlacementById(id);
  if (!existing) return null;
  const next = {
    countrySlug: patch.countrySlug !== undefined ? patch.countrySlug : existing.countrySlug,
    placeId: patch.placeId !== undefined ? patch.placeId : existing.placeId,
    category: patch.category !== undefined ? patch.category : existing.category,
    placementLocation: patch.placementLocation !== undefined ? patch.placementLocation : existing.placementLocation,
    pageRoute: patch.pageRoute !== undefined ? patch.pageRoute : existing.pageRoute,
    sectionIdentifier: patch.sectionIdentifier !== undefined ? patch.sectionIdentifier : existing.sectionIdentifier,
    imageRole: patch.imageRole !== undefined ? patch.imageRole : existing.imageRole,
    displayOrder: patch.displayOrder !== undefined ? Number(patch.displayOrder) : existing.displayOrder,
    isGlobal: patch.isGlobal !== undefined ? (patch.isGlobal ? 1 : 0) : (existing.isGlobal ? 1 : 0),
    isPublished: patch.isPublished !== undefined ? (patch.isPublished ? 1 : 0) : (existing.isPublished ? 1 : 0),
    isAuto: patch.isAuto !== undefined ? (patch.isAuto ? 1 : 0) : (existing.isAuto ? 1 : 0),
  };
  await db.execute({
    sql: `UPDATE media_placements SET country_slug = ?, place_id = ?, category = ?, placement_location = ?, page_route = ?,
          section_identifier = ?, image_role = ?, display_order = ?, is_global = ?, is_published = ?, is_auto = ?, updated_at = datetime('now')
          WHERE id = ?`,
    args: [next.countrySlug || null, next.placeId ?? null, next.category, next.placementLocation, next.pageRoute, next.sectionIdentifier,
      next.imageRole, next.displayOrder, next.isGlobal, next.isPublished, next.isAuto, Number(id)],
  });
  return getPlacementById(id);
}

export async function deletePlacement(id) {
  const db = await ensureSchema();
  const existing = await getPlacementById(id);
  if (!existing) return null;
  await db.execute({ sql: "DELETE FROM media_placements WHERE id = ?", args: [Number(id)] });
  return existing;
}

export async function ensureAutoPlacements(media) {
  const db = await ensureSchema();
  const { autoPlacementsFor } = await import("../placements.js");
  for (const p of autoPlacementsFor(media)) {
    await db.execute({
      sql: `INSERT OR IGNORE INTO media_placements
        (media_id, country_slug, category, placement_location, page_route, section_identifier, image_role, display_order, is_global, is_published, is_auto)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 1, 1)`,
      args: [media.id, p.countrySlug, media.category, p.placementLocation, p.pageRoute, p.sectionIdentifier, p.imageRole, p.isGlobal ? 1 : 0],
    });
  }
}

export async function syncAutoPlacements(media) {
  const db = await ensureSchema();
  await db.execute({ sql: "DELETE FROM media_placements WHERE media_id = ? AND is_auto = 1", args: [media.id] });
  await ensureAutoPlacements(media);
}

export async function countMediaWithSameImage(imageUrl) {
  if (!imageUrl) return 0;
  const db = await ensureSchema();
  const res = await db.execute({ sql: "SELECT COUNT(*) AS n FROM media WHERE image_url = ?", args: [imageUrl] });
  return Number(res.rows[0]?.n || 0);
}

/* ---------------- Galleries (driven by placements) ---------------- */

export async function listGalleryMedia({ countrySlug = "", globalOnly = false, category = "", q = "", page = 1, limit = 24, includeFlags = false } = {}) {
  const db = await ensureSchema();
  const where = ["p.is_published = 1", "m.is_published = 1"];
  const args = [];
  if (globalOnly) where.push("p.is_global = 1");
  if (countrySlug) {
    where.push(globalOnly ? "m.country_slug = ?" : "p.country_slug = ?");
    args.push(countrySlug);
  }
  if (category) { where.push("m.category = ?"); args.push(category); }
  else if (!includeFlags) where.push("m.category <> 'flag'");
  if (q) {
    const pattern = likeContains(q);
    where.push(`(m.title LIKE ?${LIKE_ESCAPE} OR m.alt_text LIKE ?${LIKE_ESCAPE})`);
    args.push(pattern, pattern);
  }
  const whereSql = `WHERE ${where.join(" AND ")}`;
  const [countRes, res] = await Promise.all([
    db.execute({
      sql: `SELECT COUNT(DISTINCT m.id) AS n FROM media m JOIN media_placements p ON p.media_id = m.id ${whereSql}`,
      args,
    }),
    db.execute({
      sql: `SELECT m.*, MAX(p.is_global) AS is_global, GROUP_CONCAT(DISTINCT p.placement_location) AS placement_list
            FROM media m JOIN media_placements p ON p.media_id = m.id
            ${whereSql} GROUP BY m.id ORDER BY m.display_order ASC, m.id DESC LIMIT ? OFFSET ?`,
      args: [...args, limit, (page - 1) * limit],
    }),
  ]);
  const total = Number(countRes.rows[0]?.n || 0);
  return {
    data: res.rows.map((row) => ({ ...mediaRow(row), placementList: String(row.placement_list || "").split(",").filter(Boolean) })),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

/**
 * Media assigned to a country section. When `fallbackCategories` is provided,
 * explicit `placement` matches always outrank category matches in one query,
 * avoiding a second round trip when a section has few/high-priority images.
 */
export async function listCountrySectionMedia(countrySlug, { placement = "", categories = [], fallbackCategories = [], limit = 12 } = {}) {
  const db = await ensureSchema();
  const where = ["p.country_slug = ?", "p.is_published = 1", "m.is_published = 1"];
  const args = [countrySlug];
  if (placement) {
    if (fallbackCategories.length) {
      where.push(`(p.placement_location = ? OR m.category IN (${fallbackCategories.map(() => "?").join(", ")}))`);
      args.push(placement, ...fallbackCategories);
    } else {
      where.push("p.placement_location = ?");
      args.push(placement);
    }
  }
  if (categories.length) {
    where.push(`m.category IN (${categories.map(() => "?").join(", ")})`);
    args.push(...categories);
  }
  const selectArgs = placement ? [placement, ...args, limit] : [...args, limit];
  const res = await db.execute({
    sql: `SELECT m.*,
            ${placement ? "MIN(CASE WHEN p.placement_location = ? THEN 0 ELSE 1 END) AS placement_priority," : ""}
            MAX(p.display_order) AS placement_order
          FROM media m JOIN media_placements p ON p.media_id = m.id
          WHERE ${where.join(" AND ")} GROUP BY m.id
          ORDER BY ${placement ? "placement_priority ASC," : ""} placement_order ASC, m.id DESC LIMIT ?`,
    args: selectArgs,
  });
  return res.rows.map(mediaRow);
}

export async function listCountryStories(countrySlug, limit = 6) {
  const db = await ensureSchema();
  const res = await db.execute({
    sql: "SELECT * FROM stories WHERE is_published = 1 AND country_slug = ? ORDER BY created_at DESC, id DESC LIMIT ?",
    args: [countrySlug, limit],
  });
  return res.rows.map(storyRow);
}

/** Media explicitly placed on a specific destination/city/attraction record. */
export async function listPlaceMedia(countrySlug, placeId, limit = 12) {
  const db = await ensureSchema();
  const res = await db.execute({
    sql: `SELECT m.* FROM media m JOIN media_placements p ON p.media_id = m.id
          WHERE p.is_published = 1 AND m.is_published = 1 AND p.country_slug = ? AND p.place_id = ?
          GROUP BY m.id ORDER BY MIN(p.display_order) ASC, m.id DESC LIMIT ?`,
    args: [countrySlug, Number(placeId), limit],
  });
  return res.rows.map(mediaRow);
}

/* ---------------- Tourism resources ---------------- */

export async function listTourismResources({ countrySlug = "", scope = "", onlyPublished = true, limit = 500 } = {}) {
  const db = await ensureSchema();
  const where = [];
  const args = [];
  if (countrySlug) { where.push("t.country_slug = ?"); args.push(countrySlug); }
  if (scope === "global") where.push("t.country_slug IS NULL");
  if (scope === "country") where.push("t.country_slug IS NOT NULL");
  if (onlyPublished) where.push("t.is_published = 1");
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const res = await db.execute({
    sql: `SELECT t.*, c.name AS country_name, c.continent_slug FROM tourism_resources t LEFT JOIN countries c ON c.slug = t.country_slug
          ${whereSql} ORDER BY t.sort_order, c.name COLLATE NOCASE, t.name COLLATE NOCASE LIMIT ?`,
    args: [...args, limit],
  });
  return res.rows.map(tourismRow);
}

export async function getTourismResourceById(id) {
  const db = await ensureSchema();
  const res = await db.execute({
    sql: `SELECT t.*, c.name AS country_name, c.continent_slug FROM tourism_resources t LEFT JOIN countries c ON c.slug = t.country_slug WHERE t.id = ?`,
    args: [Number(id)],
  });
  return tourismRow(res.rows[0]);
}

export async function createTourismResource(input) {
  const db = await ensureSchema();
  const res = await db.execute({
    sql: `INSERT INTO tourism_resources (country_slug, scope, name, url, source_reference, verification_status, last_verified_at, is_published, sort_order)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    args: [
      input.countrySlug || null, input.scope || (input.countrySlug ? "country" : "global"), input.name, input.url,
      input.sourceReference || null, input.verificationStatus || "unverified", input.lastVerifiedAt || null,
      input.isPublished === false ? 0 : 1, Number(input.sortOrder || 0),
    ],
  });
  return getTourismResourceById(res.rows[0]?.id);
}

export async function upsertTourismResource(input) {
  const db = await ensureSchema();
  await db.execute({
    sql: `INSERT INTO tourism_resources (country_slug, scope, name, url, source_reference, verification_status, last_verified_at, is_published, sort_order)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(url) DO UPDATE SET country_slug = excluded.country_slug, scope = excluded.scope, name = excluded.name,
            source_reference = excluded.source_reference, verification_status = excluded.verification_status,
            last_verified_at = excluded.last_verified_at, is_published = excluded.is_published, sort_order = excluded.sort_order,
            updated_at = datetime('now')`,
    args: [
      input.countrySlug || null, input.scope || (input.countrySlug ? "country" : "global"), input.name, input.url,
      input.sourceReference || null, input.verificationStatus || "unverified", input.lastVerifiedAt || null,
      input.isPublished === false ? 0 : 1, Number(input.sortOrder || 0),
    ],
  });
  const res = await db.execute({ sql: "SELECT id FROM tourism_resources WHERE url = ?", args: [input.url] });
  return getTourismResourceById(res.rows[0]?.id);
}

export async function updateTourismResource(id, patch) {
  const db = await ensureSchema();
  const existing = await getTourismResourceById(id);
  if (!existing) return null;
  const next = {
    countrySlug: patch.countrySlug !== undefined ? patch.countrySlug : existing.countrySlug,
    scope: patch.scope !== undefined ? patch.scope : existing.scope,
    name: patch.name !== undefined ? patch.name : existing.name,
    url: patch.url !== undefined ? patch.url : existing.url,
    sourceReference: patch.sourceReference !== undefined ? patch.sourceReference : existing.sourceReference,
    verificationStatus: patch.verificationStatus !== undefined ? patch.verificationStatus : existing.verificationStatus,
    lastVerifiedAt: patch.lastVerifiedAt !== undefined ? patch.lastVerifiedAt : existing.lastVerifiedAt,
    isPublished: patch.isPublished !== undefined ? (patch.isPublished ? 1 : 0) : (existing.isPublished ? 1 : 0),
    sortOrder: patch.sortOrder !== undefined ? Number(patch.sortOrder) : existing.sortOrder,
  };
  await db.execute({
    sql: `UPDATE tourism_resources SET country_slug = ?, scope = ?, name = ?, url = ?, source_reference = ?, verification_status = ?,
          last_verified_at = ?, is_published = ?, sort_order = ?, updated_at = datetime('now') WHERE id = ?`,
    args: [next.countrySlug || null, next.scope, next.name, next.url, next.sourceReference || null, next.verificationStatus,
      next.lastVerifiedAt || null, next.isPublished, next.sortOrder, Number(id)],
  });
  return getTourismResourceById(id);
}

export async function deleteTourismResource(id) {
  const db = await ensureSchema();
  const existing = await getTourismResourceById(id);
  if (!existing) return null;
  await db.execute({ sql: "DELETE FROM tourism_resources WHERE id = ?", args: [Number(id)] });
  return existing;
}

/* ---------------- Misc ---------------- */

export async function listAllCountrySlugs() {
  const db = await ensureSchema();
  const res = await db.execute({ sql: "SELECT slug FROM countries WHERE is_published = 1 ORDER BY name COLLATE NOCASE", args: [] });
  return res.rows.map((r) => r.slug);
}
