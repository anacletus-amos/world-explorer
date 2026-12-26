import { requireAdmin } from "@/lib/auth.js";
import { getStats, listAudit } from "@/lib/db/queries.js";
import { json, apiError, serverError } from "@/lib/api.js";

export async function GET() {
  const auth = await requireAdmin("settings");
  if (auth.error) return apiError(auth.error, auth.status, "unauthorized");
  try {
    const [stats, audit] = await Promise.all([getStats(), listAudit(10)]);
    return json({ data: { stats, recentAudit: audit } });
  } catch (err) {
    return serverError("admin.stats", err, "Could not load administrator statistics.");
  }
}
