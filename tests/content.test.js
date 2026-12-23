import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Isolated database for this test file (each node:test file runs in its own process).
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "we-content-test-"));
process.env.DATABASE_URL = `file:${path.join(dir, "content.db")}`;

const queries = await import("../src/lib/db/queries.js");
const { validatePlacementFields, validateTourismFields } = await import("../src/lib/content-admin.js");
const { sniffImageType } = await import("../src/lib/uploads.js");

test("media placements drive country and global galleries", async () => {
  await queries.upsertContinent({ slug: "africa", name: "Africa", description: "" });
  await queries.upsertCountry({
    slug: "tanzania", name: "Tanzania", cca3: "TZA", cca2: "TZ", continentSlug: "africa",
    capital: "Dodoma", languages: ["Swahili"], currencies: [], borders: [], tags: ["wildlife"],
    independent: true, unMember: true, description: "Test country",
  });
  await queries.upsertMedia({
    slug: "elephant", title: "Elephant", altText: "Elephant at dusk", imageUrl: "https://example.com/elephant.jpg",
    countrySlug: "tanzania", category: "wildlife",
  });

  const placements = await queries.listPlacements({ countrySlug: "tanzania" });
  assert.ok(placements.some((p) => p.placementLocation === "country_wildlife"), "wildlife placement exists");
  assert.ok(placements.some((p) => p.placementLocation === "country_gallery"), "country gallery placement exists");
  const media = await queries.getMediaBySlug("elephant");
  const allPlacements = await queries.listPlacements({ mediaIds: [media.id] });
  assert.ok(allPlacements.some((p) => p.isGlobal), "global gallery placement exists");

  const global = await queries.listGalleryMedia({ globalOnly: true });
  assert.equal(global.meta.total, 1);
  const country = await queries.listGalleryMedia({ countrySlug: "tanzania" });
  assert.equal(country.meta.total, 1);
  const other = await queries.listGalleryMedia({ countrySlug: "kenya" });
  assert.equal(other.meta.total, 0, "an image never leaks into an unrelated country");

  const usage = await queries.getMediaUsage(placements[0].mediaId);
  assert.ok(usage.total >= 3);
  assert.deepEqual(usage.countries, ["tanzania"]);
});

test("country content, places, placements and tourism CRUD", async () => {
  const section = await queries.createCountrySection({
    countrySlug: "tanzania", section: "culture", title: "Languages", body: "A sourced entry.", sortOrder: 1, isPublished: true,
  });
  assert.equal(section.section, "culture");
  const listed = await queries.listCountrySections("tanzania", { section: "culture" });
  assert.equal(listed.length, 1);
  const updatedSection = await queries.updateCountrySection(section.id, { title: "Languages & communities" });
  assert.equal(updatedSection.title, "Languages & communities");

  const place = await queries.createPlace({
    countrySlug: "tanzania", type: "destination", slug: "serengeti", name: "Serengeti",
    summary: "A test destination", lat: -2.33, lng: 34.83, isPublished: true,
  });
  assert.equal(place.slug, "serengeti");
  assert.equal((await queries.getPlace("tanzania", "destination", "serengeti")).name, "Serengeti");
  assert.equal((await queries.listPlaces({ countrySlug: "tanzania", type: "destination" })).meta.total, 1);
  assert.equal((await queries.updatePlace(place.id, { isFeatured: true })).isFeatured, true);

  const media = await queries.getMediaBySlug("elephant");
  const custom = await queries.createPlacement({
    mediaId: media.id, countrySlug: "tanzania", placeId: place.id, placementLocation: "destination_hero",
    pageRoute: "/countries/tanzania/destinations/serengeti", sectionIdentifier: "destination-hero",
    imageRole: "hero", displayOrder: 2, isGlobal: false, isPublished: true,
  });
  assert.equal(custom.placeId, place.id);
  assert.equal((await queries.listPlaceMedia("tanzania", place.id)).length, 1);
  const edited = await queries.updatePlacement(custom.id, { isPublished: false });
  assert.equal(edited.isPublished, false);
  await queries.deletePlacement(custom.id);
  assert.equal(await queries.getPlacementById(custom.id), null);

  const tourism = await queries.createTourismResource({
    countrySlug: "tanzania", name: "Tanzania Tourist Board", url: "https://example.com/tourism",
    verificationStatus: "verified", lastVerifiedAt: "2026-12-23", sourceReference: "test reference",
  });
  assert.equal(tourism.scope, "country");
  assert.equal((await queries.listTourismResources({ countrySlug: "tanzania" })).length, 1);
  const globalTourism = await queries.createTourismResource({ name: "Global reference", url: "https://example.com/global" });
  assert.equal(globalTourism.scope, "global");
  assert.equal((await queries.listTourismResources({ scope: "global" })).length, 1);
  assert.equal((await queries.updateTourismResource(tourism.id, { verificationStatus: "pending" })).verificationStatus, "pending");
  await queries.deleteTourismResource(tourism.id);
  assert.equal((await queries.listTourismResources({ countrySlug: "tanzania" })).length, 0);

  await queries.deleteCountrySection(section.id);
  assert.equal((await queries.listCountrySections("tanzania")).length, 0);
  await queries.deletePlace(place.id);
  assert.equal(await queries.getPlaceById(place.id), null);
});

test("validators reject unsafe or incomplete placements and tourism links", async () => {
  const media = await queries.getMediaBySlug("elephant");
  const missingCountry = await validatePlacementFields({ mediaId: media.id, placementLocation: "country_wildlife" }, { partial: false });
  assert.match(String(missingCountry.error), /requires a country/);

  const badUrl = await validateTourismFields({ name: "X", url: "javascript:alert(1)" }, { partial: false });
  assert.ok(badUrl.error);
  const goodUrl = await validateTourismFields({ name: "X", url: "https://example.com" }, { partial: false });
  assert.equal(goodUrl.fields.url, "https://example.com/");
});

test("upload signature sniffing rejects disguised files", () => {
  assert.equal(sniffImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])), ".jpg");
  assert.equal(sniffImageType(Buffer.from("<?php echo 1; ?>")), null);
  assert.equal(sniffImageType(Buffer.alloc(4)), null);
});

test("country deletion preserves media files and removes country-scoped records", async () => {
  const usage = await queries.getCountryUsage("tanzania");
  assert.ok(usage.media >= 1);
  assert.ok(usage.placements >= 1);
  await queries.deleteCountryCascade("tanzania");
  assert.equal(await queries.getCountryForAdmin("tanzania"), null);
  const media = await queries.getMediaBySlug("elephant");
  assert.ok(media, "media record survives country deletion");
  assert.equal(media.countrySlug, null, "country association is cleared, not the asset");
  const global = await queries.listGalleryMedia({ globalOnly: true });
  assert.equal(global.meta.total, 1, "global gallery placement is preserved");
});
