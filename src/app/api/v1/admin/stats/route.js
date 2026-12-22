import { isAdmin } from "@/lib/auth.js";
import { getStats, listAudit } from "@/lib/db/queries.js";
import { json, apiError } from "@/lib/api.js";

export async function GET() {
  if (!(await isAdmin())) return apiError("Administrator authentication required.", 401, "unauthorized");
  try {
    const [stats, audit] = await Promise.all([getStats(), listAudit(10)]);
    return json({ data: { stats, recentAudit: audit } });
  } catch {
    return apiError("Could not load administrator statistics.", 500, "server_error");
  }
}
