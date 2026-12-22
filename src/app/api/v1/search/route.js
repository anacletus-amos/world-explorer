import { searchAll } from "@/lib/db/queries.js";
import { json, apiError } from "@/lib/api.js";

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") || "").trim();
    if (!q) return apiError("Query parameter ?q= is required.", 400, "missing_query");
    const results = await searchAll(q, { countryLimit: 50 });
    return json({
      data: results,
      meta: { query: q, total: results.countries.length + results.stories.length + results.media.length },
    });
  } catch {
    return apiError("Search failed.", 500, "server_error");
  }
}
