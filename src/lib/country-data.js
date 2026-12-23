import { cache } from "react";
import { getCountryBySlug, listTourismResources } from "@/lib/db/queries.js";

/**
 * Request-scoped deduplication for country data.
 * A layout, a page and its metadata all need the same country record; React's
 * cache keeps that to one database query per render pass.
 */
export const getCountryCached = cache(async (slug) => getCountryBySlug(slug));

export const getCountryTourismCached = cache(async (slug) => listTourismResources({ countrySlug: slug }));
