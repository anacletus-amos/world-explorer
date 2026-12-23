import { listCountries, listStories, listPlaces } from "@/lib/db/queries.js";
import { COUNTRY_SECTIONS, placeHref } from "@/lib/country-sections.js";
import { siteUrl } from "@/lib/format.js";

export const revalidate = 3600;

const STATIC_PATHS = [
  "/",
  "/explore",
  "/countries",
  "/destinations",
  "/cultures",
  "/history",
  "/food",
  "/travel-guide",
  "/gallery",
  "/stories",
  "/tourism-resources",
  "/about",
  "/privacy",
  "/terms",
];

export default async function sitemap() {
  const base = siteUrl();
  const entries = STATIC_PATHS.map((p) => ({ url: `${base}${p}`, lastModified: new Date() }));
  try {
    const countries = await listCountries({ limit: 300, sort: "name" });
    for (const c of countries.data) {
      entries.push({ url: `${base}/countries/${c.slug}`, lastModified: new Date() });
      for (const section of COUNTRY_SECTIONS) {
        if (section.slug === "gallery") continue; // filtered gallery URLs are not canonical
        entries.push({ url: `${base}/countries/${c.slug}/${section.slug}`, lastModified: new Date() });
      }
    }
    const places = await listPlaces({ limit: 5000, onlyPublished: true });
    for (const p of places.data) {
      entries.push({ url: `${base}${placeHref(p.countrySlug, p.type, p.slug)}`, lastModified: new Date() });
    }
    const stories = await listStories({ limit: 100 });
    for (const s of stories.data) {
      entries.push({ url: `${base}/stories/${s.slug}`, lastModified: new Date() });
    }
  } catch {
    // Static entries still produce a valid sitemap before seeding.
  }
  return entries;
}
