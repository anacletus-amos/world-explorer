import { listContinentsWithCounts } from "@/lib/db/queries.js";
import { json, apiError } from "@/lib/api.js";

export async function GET() {
  try {
    const continents = await listContinentsWithCounts();
    return json({ data: continents, meta: { total: continents.length } });
  } catch {
    return apiError("Could not load continents.", 500, "server_error");
  }
}
