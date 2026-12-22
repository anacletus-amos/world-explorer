import { listMedia } from "@/lib/db/queries.js";
import { parsePagination } from "@/lib/format.js";
import { json, apiError } from "@/lib/api.js";

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const { page, limit } = parsePagination(url.searchParams, { defaultLimit: 24 });
    const result = await listMedia({
      category: url.searchParams.get("category") || "",
      countrySlug: url.searchParams.get("country") || "",
      page,
      limit,
    });
    return json({ data: result.data, meta: result.meta });
  } catch {
    return apiError("Could not load the gallery.", 500, "server_error");
  }
}
