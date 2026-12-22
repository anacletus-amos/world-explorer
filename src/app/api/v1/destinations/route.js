import { listCountries } from "@/lib/db/queries.js";
import { parsePagination } from "@/lib/format.js";
import { json, apiError } from "@/lib/api.js";

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const { page, limit } = parsePagination(url.searchParams, { defaultLimit: 24 });
    const result = await listCountries({
      continent: url.searchParams.get("continent") || "",
      page,
      limit,
      sort: "population_desc",
    });
    return json({ data: result.data, meta: { ...result.meta, source: "countries" } });
  } catch {
    return apiError("Could not load destinations.", 500, "server_error");
  }
}
