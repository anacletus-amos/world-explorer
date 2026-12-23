/**
 * Import the verified official-tourism link list into the database.
 * Existing records are matched by URL (upsert) so admin edits are preserved
 * for other URLs and nothing is duplicated.
 *
 * Usage: node scripts/seed-tourism.mjs
 */
import { ensureSchema } from "../src/lib/db/client.js";
import { upsertTourismResource } from "../src/lib/db/queries.js";
import { TOURISM_RESOURCES, GLOBAL_TOURISM_RESOURCES, TOURISM_VERIFIED_AT } from "../src/lib/tourism-resources.js";

const db = await ensureSchema();
const countries = await db.execute("SELECT slug, cca3, name FROM countries");
const byCca3 = new Map(countries.rows.map((r) => [String(r.cca3 || "").toUpperCase(), { slug: r.slug, name: r.name }]));

let seeded = 0;
const missing = [];
for (const [index, resource] of TOURISM_RESOURCES.entries()) {
  const country = byCca3.get(resource.cca3);
  if (!country) { missing.push(resource.cca3); continue; }
  await upsertTourismResource({
    countrySlug: country.slug,
    scope: "country",
    name: resource.name,
    url: resource.url,
    sourceReference: `Official tourism board website for ${country.name}`,
    verificationStatus: "verified",
    lastVerifiedAt: TOURISM_VERIFIED_AT,
    isPublished: true,
    sortOrder: index,
  });
  seeded += 1;
}
for (const [index, resource] of GLOBAL_TOURISM_RESOURCES.entries()) {
  await upsertTourismResource({
    countrySlug: null,
    scope: "global",
    name: resource.name,
    url: resource.url,
    sourceReference: resource.detail,
    verificationStatus: "verified",
    lastVerifiedAt: TOURISM_VERIFIED_AT,
    isPublished: true,
    sortOrder: 1000 + index,
  });
}
console.log(`Tourism resources seeded: ${seeded} country boards + ${GLOBAL_TOURISM_RESOURCES.length} global resources.`);
if (missing.length) console.warn(`No matching country for ISO codes: ${missing.join(", ")}`);
