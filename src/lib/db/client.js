import { createClient } from "@libsql/client";
import { MIGRATION_SQL } from "./schema-sql.js";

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

export async function ensureSchema() {
  const db = getDb();
  if (!schemaReady) {
    schemaReady = (async () => {
      const statements = MIGRATION_SQL.split(";").map((s) => s.trim()).filter(Boolean);
      for (const sql of statements) {
        await db.execute(sql);
      }
    })();
  }
  await schemaReady;
  return db;
}
