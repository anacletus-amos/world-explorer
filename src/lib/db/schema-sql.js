/**
 * Versioned SQL schema (SQLite / libSQL compatible).
 *
 * Migrations are append-only: each entry has a version, a name and SQL that
 * is safe to re-run. `client.js` records applied versions in
 * `schema_migrations`, verifies pending migrations before executing them and
 * runs each migration inside a write transaction. Column additions are listed
 * separately because SQLite has no `ADD COLUMN IF NOT EXISTS`; the runner
 * checks `PRAGMA table_info` first, so they are applied exactly once.
 */

const BASELINE_SQL = `
CREATE TABLE IF NOT EXISTS continents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS countries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  official_name TEXT,
  cca2 TEXT,
  cca3 TEXT UNIQUE,
  continent_slug TEXT NOT NULL DEFAULT '',
  subregion TEXT,
  capital TEXT,
  population INTEGER,
  area_km2 REAL,
  lat REAL,
  lng REAL,
  languages TEXT NOT NULL DEFAULT '[]',
  currencies TEXT NOT NULL DEFAULT '[]',
  borders TEXT NOT NULL DEFAULT '[]',
  landlocked INTEGER NOT NULL DEFAULT 0,
  independent INTEGER NOT NULL DEFAULT 0,
  un_member INTEGER NOT NULL DEFAULT 0,
  status TEXT,
  flag_png TEXT,
  tags TEXT NOT NULL DEFAULT '[]',
  description TEXT NOT NULL DEFAULT '',
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_countries_continent ON countries(continent_slug);
CREATE INDEX IF NOT EXISTS idx_countries_name ON countries(name);
CREATE INDEX IF NOT EXISTS idx_countries_published ON countries(is_published);
CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  source_url TEXT,
  photographer TEXT,
  license TEXT,
  attribution TEXT,
  country_slug TEXT,
  category TEXT NOT NULL DEFAULT 'landscape',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_media_country ON media(country_slug);
CREATE INDEX IF NOT EXISTS idx_media_category ON media(category);
CREATE TABLE IF NOT EXISTS stories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'learning',
  hero_image TEXT,
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_slug TEXT,
  details TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

const CONTENT_SQL = `
CREATE TABLE IF NOT EXISTS roles (
  name TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  permissions TEXT NOT NULL DEFAULT '[]'
);
INSERT OR IGNORE INTO roles (name, label, permissions) VALUES
  ('admin', 'Administrator', '["content","media","countries","tourism","settings","users"]'),
  ('editor', 'Editor', '["content","media"]');

CREATE TABLE IF NOT EXISTS places (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  country_slug TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'destination',
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  lat REAL,
  lng REAL,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (country_slug, type, slug)
);
CREATE INDEX IF NOT EXISTS idx_places_country_type ON places(country_slug, type);
CREATE INDEX IF NOT EXISTS idx_places_published ON places(is_published);

CREATE TABLE IF NOT EXISTS country_sections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  country_slug TEXT NOT NULL,
  section TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  media_id INTEGER REFERENCES media(id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_country_sections_country ON country_sections(country_slug, section);
CREATE INDEX IF NOT EXISTS idx_country_sections_published ON country_sections(is_published);

CREATE TABLE IF NOT EXISTS media_placements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  media_id INTEGER NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  country_slug TEXT,
  place_id INTEGER REFERENCES places(id) ON DELETE SET NULL,
  category TEXT NOT NULL DEFAULT '',
  placement_location TEXT NOT NULL DEFAULT 'global_gallery',
  page_route TEXT NOT NULL DEFAULT '',
  section_identifier TEXT NOT NULL DEFAULT '',
  image_role TEXT NOT NULL DEFAULT 'gallery',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_global INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  is_auto INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_placements_media ON media_placements(media_id);
CREATE INDEX IF NOT EXISTS idx_placements_country ON media_placements(country_slug);
CREATE INDEX IF NOT EXISTS idx_placements_location ON media_placements(placement_location);
CREATE INDEX IF NOT EXISTS idx_placements_global ON media_placements(is_global, is_published);
CREATE UNIQUE INDEX IF NOT EXISTS idx_placements_unique
  ON media_placements(media_id, placement_location, page_route, section_identifier);

CREATE TABLE IF NOT EXISTS tourism_resources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  country_slug TEXT,
  scope TEXT NOT NULL DEFAULT 'country',
  name TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  source_reference TEXT,
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  last_verified_at TEXT,
  is_published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_tourism_country ON tourism_resources(country_slug);
CREATE INDEX IF NOT EXISTS idx_tourism_scope ON tourism_resources(scope);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

const BACKFILL_SQL = `
INSERT INTO media_placements
  (media_id, country_slug, category, placement_location, page_route, section_identifier, image_role, display_order, is_global, is_published, is_auto)
SELECT m.id, NULL, m.category, 'global_gallery', '/gallery', 'global-gallery', 'gallery', 0, 1, 1, 1
FROM media m
WHERE NOT EXISTS (
  SELECT 1 FROM media_placements p
  WHERE p.media_id = m.id AND p.placement_location = 'global_gallery'
);

INSERT INTO media_placements
  (media_id, country_slug, category, placement_location, page_route, section_identifier, image_role, display_order, is_global, is_published, is_auto)
SELECT m.id, m.country_slug, m.category,
  CASE m.category
    WHEN 'wildlife' THEN 'country_wildlife'
    WHEN 'culture' THEN 'country_culture'
    WHEN 'heritage' THEN 'country_history'
    WHEN 'food' THEN 'country_food'
    WHEN 'nature' THEN 'country_nature'
    WHEN 'landscape' THEN 'country_nature'
    WHEN 'coast' THEN 'country_nature'
    WHEN 'city' THEN 'country_cities'
    WHEN 'flag' THEN 'country_overview'
    ELSE 'country_overview'
  END,
  '/countries/' || m.country_slug,
  CASE m.category
    WHEN 'wildlife' THEN 'wildlife-collection'
    WHEN 'culture' THEN 'culture-collection'
    WHEN 'heritage' THEN 'history-collection'
    WHEN 'food' THEN 'food-collection'
    WHEN 'nature' THEN 'nature-collection'
    WHEN 'landscape' THEN 'nature-collection'
    WHEN 'coast' THEN 'nature-collection'
    WHEN 'city' THEN 'cities-collection'
    WHEN 'flag' THEN 'country-hero'
    ELSE 'country-overview'
  END,
  CASE m.category WHEN 'flag' THEN 'hero' ELSE 'card' END,
  0, 0, 1, 1
FROM media m
WHERE m.country_slug IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM media_placements p
    WHERE p.media_id = m.id AND p.country_slug = m.country_slug AND p.is_global = 0
  );

INSERT INTO media_placements
  (media_id, country_slug, category, placement_location, page_route, section_identifier, image_role, display_order, is_global, is_published, is_auto)
SELECT m.id, m.country_slug, m.category, 'country_gallery', '/countries/' || m.country_slug || '/gallery', 'country-gallery', 'gallery', 0, 0, 1, 1
FROM media m
WHERE m.country_slug IS NOT NULL AND m.category <> 'flag'
  AND NOT EXISTS (
    SELECT 1 FROM media_placements p
    WHERE p.media_id = m.id AND p.placement_location = 'country_gallery'
  );
`;

export const MIGRATIONS = [
  { version: 1, name: "baseline", sql: BASELINE_SQL },
  {
    version: 2,
    name: "country content, media placements, tourism resources and roles",
    sql: CONTENT_SQL,
    alters: [
      { table: "media", column: "is_published", ddl: "ALTER TABLE media ADD COLUMN is_published INTEGER NOT NULL DEFAULT 1" },
      { table: "media", column: "destination_slug", ddl: "ALTER TABLE media ADD COLUMN destination_slug TEXT" },
      { table: "media", column: "city_slug", ddl: "ALTER TABLE media ADD COLUMN city_slug TEXT" },
      { table: "media", column: "display_order", ddl: "ALTER TABLE media ADD COLUMN display_order INTEGER NOT NULL DEFAULT 0" },
      { table: "stories", column: "country_slug", ddl: "ALTER TABLE stories ADD COLUMN country_slug TEXT" },
      { table: "countries", column: "featured_media_id", ddl: "ALTER TABLE countries ADD COLUMN featured_media_id INTEGER" },
    ],
  },
  { version: 3, name: "backfill media placements from the existing media library", sql: BACKFILL_SQL },
  {
    version: 4,
    name: "record the administrator actor on audit log entries",
    sql: "",
    alters: [
      { table: "audit_logs", column: "actor", ddl: "ALTER TABLE audit_logs ADD COLUMN actor TEXT" },
    ],
  },
];

/** Baseline SQL, kept for scripts that only need the original tables. */
export const MIGRATION_SQL = BASELINE_SQL;
