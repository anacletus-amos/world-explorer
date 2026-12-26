import { getCountryCached } from "@/lib/country-data.js";
import { getPlace } from "@/lib/db/queries.js";
import { placeTypeLabel } from "@/lib/country-sections.js";
import { siteUrl, slugify } from "@/lib/format.js";

const SECTION = { destination: "destinations", city: "cities", attraction: "attractions" };

/** Metadata for destination/city/attraction detail pages, including the capital fallback. */
export async function placeMetadata(paramsPromise, type) {
  const params = await paramsPromise;
  const country = await getCountryCached(params.slug);
  if (!country) return { title: "Country not found" };
  const slug = type === "city" ? params.city : type === "destination" ? params.destination : params.attraction;
  let place = await getPlace(country.slug, type, slug).catch((err) => {
    console.error(`[place-metadata] lookup failed for ${country.slug}/${type}/${slug}:`, err?.message || err);
    throw err;
  });
  if (!place && type === "city" && country.capital && slug === slugify(country.capital)) {
    place = { name: country.capital, summary: `Capital city of ${country.name}.` };
  }
  if (!place) return { title: "Place not found" };
  const title = `${place.name} — ${placeTypeLabel(type)} in ${country.name}`;
  const description = place.summary || `${place.name}, ${country.name}. Explore recorded facts, photography and official tourism resources.`;
  const path = `/countries/${country.slug}/${SECTION[type]}/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, type: "website", url: `${siteUrl()}${path}` },
  };
}
