import { listCountries } from "./db/queries.js";
import { parsePagination } from "./format.js";
import { json, apiError } from "./api.js";

/**
 * Shared handler for editorial-theme collections
 * (attractions, cultures, heritage, food, wildlife).
 *
 * These endpoints return published country records carrying the matching
 * editorial tag, with the tag returned explicitly so consumers never mistake
 * a curated categorisation for a verified fact about a place.
 */
export async function themeCollection(request, tag, themeLabel) {
  try {
    const url = new URL(request.url);
    const { page, limit } = parsePagination(url.searchParams, { defaultLimit: 24 });
    const q = url.searchParams.get("q") || "";
    const continent = url.searchParams.get("continent") || "";
    const result = await listCountries({ q, continent, tag, page, limit, sort: "name" });
    return json({
      data: result.data,
      meta: { ...result.meta, theme: themeLabel, tag, source: "countries" },
    });
  } catch (err) {
    return apiError("Could not load this collection. The database may not be seeded yet.", 500, "server_error");
  }
}
