import { listCountries } from "@/lib/db/queries.js";
import { parsePagination } from "@/lib/format.js";
import { json, apiError } from "@/lib/api.js";

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const { page, limit } = parsePagination(url.searchParams, { defaultLimit: 24 });
    const result = await listCountries({
      q: url.searchParams.get("q") || "",
      continent: url.searchParams.get("continent") || "",
      tag: url.searchParams.get("tag") || "",
      page,
      limit,
      sort: url.searchParams.get("sort") || "name",
    });
    return json({ data: result.data, meta: result.meta });
  } catch {
    return apiError("Could not load countries. The database may not be seeded yet.", 500, "server_error");
  }
}
