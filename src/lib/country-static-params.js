import { listAllCountrySlugs, getCountryBySlug, listPlaces } from "./db/queries.js";
import { slugify } from "./format.js";

/**
 * Build-time params for country routes. A small prerendered subset enables
 * ISR for the whole dynamic route; every other country is rendered on first
 * request and cached, then invalidated on demand by admin mutations.
 */
export async function countryStaticParams(limit = 24) {
  try {
    return (await listAllCountrySlugs()).slice(0, limit).map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

/** Capital-city detail params (the capital always has a city page). */
export async function capitalStaticParams(limit = 24) {
  try {
    const slugs = (await listAllCountrySlugs()).slice(0, limit);
    const out = [];
    for (const slug of slugs) {
      const country = await getCountryBySlug(slug);
      if (country?.capital) out.push({ slug, city: slugify(country.capital) });
    }
    return out;
  } catch {
    return [];
  }
}

/** Params for recorded destination/city/attraction detail pages. */
export async function placeStaticParams(type, limit = 200) {
  try {
    const result = await listPlaces({ type, limit, onlyPublished: true });
    return result.data.map((p) => ({ slug: p.countrySlug, [type === "city" ? "city" : type === "destination" ? "destination" : "attraction"]: p.slug }));
  } catch {
    return [];
  }
}
