import { createClient } from "@libsql/client";
import { MIGRATIONS } from "./schema-sql.js";

/**
 * Single libSQL client. Local development uses a SQLite file
 * (`file:data/world-explorer.db`); deployment can point DATABASE_URL at a
 * Turso `libsql://` database with DATABASE_AUTH_TOKEN. The same driver and
 * SQL work for both — there is only ever one database.
 */
let client = null;
let schemaReady = null;

export function getDb() {
  if (client) return client;
  const url = process.env.DATABASE_URL || "file:data/world-explorer.db";
  const authToken = process.env.DATABASE_AUTH_TOKEN || undefined;
  client = createClient({ url, authToken });
  return client;
}

/** Test hook: forget the cached client (used by integration tests). */
export function resetDbForTests() {
  client = null;
  schemaReady = null;
}

function statements(sql) {
  return String(sql)
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function appliedVersions(db) {
  const res = await db.execute("SELECT version FROM schema_migrations ORDER BY version");
  return new Set(res.rows.map((r) => Number(r.version)));
}

async function columnExists(db, table, column) {
  const res = await db.execute(`PRAGMA table_info(${table})`);
  return res.rows.some((r) => String(r.name) === column);
}

/** Fail fast on malformed migration definitions before touching the database. */
function verifyMigrations(migrations) {
  const seen = new Set();
  let previous = 0;
  for (const m of migrations) {
    if (!Number.isInteger(m.version) || m.version <= 0) throw new Error(`Invalid migration version: ${m.version}`);
    if (seen.has(m.version)) throw new Error(`Duplicate migration version: ${m.version}`);
    if (m.version <= previous) throw new Error(`Migrations must be ordered by ascending version (${m.version})`);
    if (!m.name) throw new Error(`Migration ${m.version} has no name`);
    if (!m.sql && !(m.alters?.length)) throw new Error(`Migration ${m.version} has no SQL`);
    seen.add(m.version);
    previous = m.version;
  }
}

async function runMigration(db, migration) {
  const tx = await db.transaction("write");
  try {
    for (const sql of statements(migration.sql)) await tx.execute(sql);
    for (const alter of migration.alters || []) {
      if (await columnExists(tx, alter.table, alter.column)) continue;
      await tx.execute(alter.ddl);
    }
    await tx.execute({
      sql: "INSERT INTO schema_migrations (version, name) VALUES (?, ?)",
      args: [migration.version, migration.name],
    });
    await tx.commit();
  } catch (err) {
    try { await tx.rollback(); } catch { /* transaction already closed */ }
    throw err;
  }
}

export async function ensureSchema() {
  const db = getDb();
  if (!schemaReady) {
    schemaReady = (async () => {
      verifyMigrations(MIGRATIONS);
      await db.execute("PRAGMA foreign_keys = ON");
      await db.execute(
        "CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL DEFAULT (datetime('now')))",
      );
      for (const migration of MIGRATIONS) {
        if ((await appliedVersions(db)).has(migration.version)) continue;
        let lastError = null;
        for (let attempt = 0; attempt < 3; attempt += 1) {
          try {
            await runMigration(db, migration);
            lastError = null;
            break;
          } catch (err) {
            lastError = err;
            // Another process (e.g. a parallel build worker) may have applied it.
            if ((await appliedVersions(db)).has(migration.version)) { lastError = null; break; }
            await new Promise((resolve) => setTimeout(resolve, 200 * (attempt + 1)));
          }
        }
        if (lastError) throw lastError;
      }
    })().catch((err) => {
      schemaReady = null; // allow a later call to retry
      throw err;
    });
  }
  await schemaReady;
  return db;
}
