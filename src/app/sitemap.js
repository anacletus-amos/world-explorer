import { listCountries, listStories } from "@/lib/db/queries.js";
import { siteUrl } from "@/lib/format.js";

export const dynamic = "force-dynamic";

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
