/**
 * Versioned SQL schema (SQLite / libSQL compatible).
 *
 * The original project declared Drizzle ORM + libSQL but contained no schema
 * or code. V2 keeps the libSQL/SQLite engine (local file for development,
 * Turso `libsql://` for deployment) and expresses the schema as explicit,
 * idempotent SQL so migrations are safe to re-run. A future phase can
 * generate Drizzle table definitions from this file with drizzle-kit.
 */
export const MIGRATION_SQL = `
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
