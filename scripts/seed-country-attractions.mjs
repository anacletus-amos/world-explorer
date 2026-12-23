/**
 * Upserts the curated signature-attraction photograph for every country in
 * COUNTRY_VERIFIED_PHOTOS (src/lib/images.js) into the media library, assigned
 * to that country with its recorded source, photographer and license.
 * Idempotent: re-running updates the same `attraction-<country>` records.
 * Usage: node scripts/seed-country-attractions.mjs
 */
import { upsertMedia, getStats } from "../src/lib/db/queries.js";
import { COUNTRY_VERIFIED_PHOTOS, countryVerifiedPhoto } from "../src/lib/images.js";

const slugs = Object.keys(COUNTRY_VERIFIED_PHOTOS);
let seeded = 0;
for (const slug of slugs) {
  const photo = countryVerifiedPhoto(slug);
  if (!photo || !photo.imageUrl) continue;
  await upsertMedia({
    slug: `attraction-${slug}`,
    title: photo.title,
    altText: photo.altText || photo.title,
    imageUrl: photo.imageUrl,
    sourceUrl: photo.sourceUrl || null,
    photographer: photo.photographer || null,
    license: photo.license || null,
    attribution: photo.license ? `${photo.photographer || "Unknown artist"} — ${photo.license}` : null,
    countrySlug: slug,
    category: photo.category || "heritage",
  });
  seeded += 1;
  console.log(`attraction-${slug}: ${photo.title}`);
}
console.log(`Seeded ${seeded} signature-attraction photographs.`);
console.log("Database statistics:", await getStats());
