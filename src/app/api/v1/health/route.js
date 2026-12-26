import { ensureSchema } from "@/lib/db/client.js";
import { json } from "@/lib/api.js";

/** Public liveness/readiness check. Never exposes connection details or credentials. */
export async function GET() {
  try {
    const db = await ensureSchema();
    await db.execute("SELECT 1");
    const versions = await db.execute("SELECT version FROM schema_migrations ORDER BY version");
    return json({
      status: "ok",
      database: "ok",
      schemaVersion: Number(versions.rows.at(-1)?.version || 0),
    });
  } catch (err) {
    console.error("[health] database check failed:", err?.message || err);
    return json({ status: "degraded", database: "unavailable" }, { status: 503 });
  }
}
