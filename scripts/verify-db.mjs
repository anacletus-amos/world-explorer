/**
 * Verify the database schema and report migration state.
 * Usage: node scripts/verify-db.mjs
 */
import { ensureSchema } from "../src/lib/db/client.js";

const db = await ensureSchema();

const migrations = await db.execute("SELECT version, name, applied_at FROM schema_migrations ORDER BY version");
console.log("Applied migrations:");
for (const row of migrations.rows) console.log(`  ${row.version}  ${row.name}  (${row.applied_at})`);

const tables = await db.execute("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name");
console.log("\nTables:", tables.rows.map((r) => r.name).join(", "));

const checks = [
  ["countries", "SELECT COUNT(*) AS n FROM countries"],
  ["media", "SELECT COUNT(*) AS n FROM media"],
  ["media placements", "SELECT COUNT(*) AS n FROM media_placements"],
  ["  global gallery", "SELECT COUNT(*) AS n FROM media_placements WHERE is_global = 1"],
  ["  country placements", "SELECT COUNT(*) AS n FROM media_placements WHERE country_slug IS NOT NULL"],
  ["country sections", "SELECT COUNT(*) AS n FROM country_sections"],
  ["places", "SELECT COUNT(*) AS n FROM places"],
  ["tourism resources", "SELECT COUNT(*) AS n FROM tourism_resources"],
];
console.log("");
for (const [label, sql] of checks) {
  const res = await db.execute(sql);
  console.log(`${label}: ${res.rows[0].n}`);
}
