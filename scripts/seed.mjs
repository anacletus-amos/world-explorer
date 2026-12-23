/**
 * Seed the World Explorer database from public, sourced datasets.
 *
 * Sources (fetched live, nothing handwritten per-country):
 *  - Countries: https://raw.githubusercontent.com/mledoze/countries (public dataset)
 *  - Population: Our World in Data population CSV (UN World Population
 *    Prospects based; latest year >= 2000 per country; nullable)
 *  - Flags: FlagCDN URLs derived from ISO codes
 *
 * Editorial tags below are a curated categorisation by ISO code (applied
 * only when the code exists in the dataset). Descriptions are composed
 * solely from recorded fields — no facts are invented.
 *
 * Usage: node scripts/seed.mjs   (or: npm run seed)
 */
import fs from "node:fs";
import path from "node:path";
import { upsertContinent, upsertCountry, upsertMedia, upsertStory, getStats, uniqueSlug } from "../src/lib/db/queries.js";
import { CONTINENTS, mapContinent, continentName } from "../src/lib/continents.js";
import { PHOTO, photoUrl, flagUrl, COUNTRY_VERIFIED_PHOTOS, countryVerifiedPhoto } from "../src/lib/images.js";
import { STORIES } from "../src/lib/stories-data.js";

const COUNTRIES_URL = "https://raw.githubusercontent.com/mledoze/countries/master/dist/countries.json";
const POPULATION_URL = "https://ourworldindata.org/grapher/population.csv";

/* Curated editorial tags by ISO3 code. Presence => country appears in that theme collection. */
const TAGS_BY_CCA3 = {
  heritage: ["ITA", "GRC", "EGY", "CHN", "IND", "MEX", "PER", "GBR", "FRA", "ESP", "TUR", "IRQ", "JOR", "ISR", "CYP", "MLT", "KHM", "IDN", "JPN", "ETH", "ARM", "GEO", "MAR", "TUN", "LKA", "BOL", "GTM"],
  food: ["ITA", "FRA", "JPN", "THA", "VNM", "IND", "MEX", "TUR", "ESP", "LBN", "MAR", "GEO", "CHN", "KOR", "PER", "GRC", "ETH", "IDN"],
  culture: ["IND", "JPN", "NGA", "ETH", "BRA", "MEX", "PER", "GRC", "ITA", "ESP", "MAR", "IDN", "TUR", "EGY", "BOL", "NZL", "IRL", "PRT"],
  nature: ["CHE", "AUT", "NZL", "NPL", "BTN", "CHL", "PER", "USA", "CAN", "ISL", "NOR", "SWE", "FIN", "AUS", "BRA", "COL", "ECU", "CRI", "MDG", "KEN", "TZA", "JPN", "CHN"],
  wildlife: ["KEN", "TZA", "BWA", "ZAF", "NAM", "IND", "AUS", "BRA", "USA", "CAN", "IDN", "MDG", "NPL", "BTN", "ECU", "COL", "ZWE", "UGA"],
};

/** Featured flags added to the media library (source: FlagCDN). */
const FLAG_MEDIA_CCA3 = ["CHE", "FRA", "JPN", "ITA", "USA", "GBR", "EGY", "IND", "BRA", "AUS", "CAN", "NZL", "TZA"];

const LANDSCAPE_MEDIA = [
  { slug: "alpine-light", title: "Alpine light", altText: "Sunlit alpine peaks above a valley", imageId: PHOTO.alpinePeak, category: "landscape" },
  { slug: "mountain-valley-evening", title: "Mountain valley in evening light", altText: "Mountain valley under dramatic clouds", imageId: PHOTO.mountainValley, category: "landscape" },
  { slug: "foggy-highlands", title: "Fog over highlands", altText: "Fog rolling across green hills", imageId: PHOTO.foggyHills, category: "landscape" },
  { slug: "forest-light", title: "Forest light", altText: "Tall trees in soft forest light", imageId: PHOTO.forest, category: "nature" },
  { slug: "desert-canyon", title: "Desert canyon", altText: "Arid canyon landscape in warm light", imageId: PHOTO.desertCanyon, category: "landscape" },
  { slug: "golden-plains", title: "Golden hour plains", altText: "Golden field under a wide sky", imageId: PHOTO.goldenField, category: "landscape" },
  { slug: "quiet-coastline", title: "Quiet coastline", altText: "Calm coastline with clear water", imageId: PHOTO.coastline, category: "coast" },
  { slug: "historic-city-dusk", title: "Historic city at dusk", altText: "Historic city buildings at dusk", imageId: PHOTO.historicCity, category: "city" },
  { slug: "old-town-street", title: "Old town street", altText: "Narrow historic street", imageId: PHOTO.europeanStreet, category: "city" },
  { slug: "aurora-sky", title: "Polar night sky", altText: "Aurora in a dark polar sky", imageId: PHOTO.auroraSky, category: "nature" },
  { slug: "lake-canoe", title: "Canoe on still water", altText: "Canoe on a calm mountain lake", imageId: PHOTO.canoeLake, category: "landscape" },
  { slug: "mountain-lake", title: "Mountain lake", altText: "Alpine lake beneath high peaks", imageId: PHOTO.mountainLake, category: "nature" },
  { slug: "savanna-plain", title: "Open savanna plain", altText: "Wide open grassland plain", imageId: PHOTO.safariPlain, category: "wildlife", countryCca3: "TZA" },
  { slug: "safari-vehicle", title: "Safari vehicle in the wild", altText: "Safari vehicle in open grassland", imageId: PHOTO.safariVehicle, category: "wildlife", countryCca3: "TZA" },
  { slug: "elephant-wild", title: "Elephant in the wild", altText: "Elephant in natural habitat", imageId: PHOTO.elephant, category: "wildlife", countryCca3: "KEN" },
  { slug: "big-cat-wild", title: "Big cat in the wild", altText: "Big cat resting in natural habitat", imageId: PHOTO.bigCat, category: "wildlife", countryCca3: "IND" },
  { slug: "torii-gate", title: "Torii gates", altText: "Torii gates at a sacred site", imageId: PHOTO.toriiGate, category: "culture", countryCca3: "JPN" },
  { slug: "whitewashed-coast", title: "Whitewashed coastal town", altText: "White buildings above the sea", imageId: PHOTO.whiteTownCoast, category: "coast", countryCca3: "GRC" },
  { slug: "market-colours", title: "Market colours", altText: "Market stall with colourful goods", imageId: PHOTO.marketStall, category: "culture" },
  { slug: "shared-table", title: "A shared table", altText: "Shared plates of food on a table", imageId: PHOTO.sharedPlates, category: "food" },
  { slug: "restaurant-evening", title: "Dinner service", altText: "Restaurant table set for dinner", imageId: PHOTO.fineDining, category: "food" },
  { slug: "ancient-stone", title: "Ancient stone", altText: "Ancient stone monument", imageId: PHOTO.colosseum, category: "heritage", countryCca3: "ITA" },
  { slug: "marble-monument", title: "Marble monument", altText: "White marble monument reflected in water", imageId: PHOTO.tajMahal, category: "heritage", countryCca3: "IND" },
  { slug: "great-wall-line", title: "A wall along the ridgeline", altText: "Long wall following a mountain ridge", imageId: PHOTO.greatWall, category: "heritage", countryCca3: "CHN" },
  { slug: "pyramids-desert", title: "Pyramids in desert light", altText: "Pyramids under desert sky", imageId: PHOTO.pyramids, category: "heritage", countryCca3: "EGY" },
  { slug: "paris-eiffel-street", title: "Street view toward the Eiffel Tower, Paris", altText: "Eiffel Tower seen from a Paris street", imageId: PHOTO.parisStreets, category: "city", countryCca3: "FRA" },
  { slug: "kyoto-pagoda-street", title: "Traditional street in Kyoto", altText: "Pagoda street in Kyoto at dusk", imageId: PHOTO.kyotoStreet, category: "city", countryCca3: "JPN" },
];

async function fetchJson(url, label) {
  const res = await fetch(url, { headers: { "User-Agent": "world-explorer-seed/2.0" } });
  if (!res.ok) throw new Error(`${label} fetch failed: HTTP ${res.status} (${url})`);
  return res.json();
}

async function fetchPopulation() {
  try {
    const res = await fetch(POPULATION_URL, {
      headers: { "User-Agent": "world-explorer-seed/2.0" },
      signal: AbortSignal.timeout(90000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const map = new Map();
    for (const line of text.split(/\r?\n/)) {
      if (!line || line.startsWith("Entity,")) continue;
      const parts = line.split(",");
      if (parts.length < 4) continue;
      const [code, yearRaw, popRaw] = parts.slice(-3);
      const year = Number(yearRaw);
      const value = Number(popRaw);
      if (!code || code.length !== 3 || !Number.isFinite(year) || !Number.isFinite(value)) continue;
      if (year < 2000) continue;
      const prev = map.get(code);
      if (!prev || year > prev.year) map.set(code, { value, year });
    }
    console.log(`Population data: ${map.size} country values loaded (latest year >= 2000 per country).`);
    return map;
  } catch (err) {
    console.warn(`Population data unavailable (${err.message}); population will be recorded as null.`);
    return new Map();
  }
}

function ensureLocalDbDir() {
  const url = process.env.DATABASE_URL || "file:data/world-explorer.db";
  if (url.startsWith("file:") && !url.includes(":memory:")) {
    const filePath = url.slice("file:".length).split("?")[0];
    const dir = path.dirname(filePath);
    if (dir && dir !== ".") fs.mkdirSync(dir, { recursive: true });
  }
}

function describeCountry(raw, continentSlug, populationEntry) {
  const kind = raw.independent ? "sovereign state" : "territory or dependency";
  const continent = continentName(continentSlug);
  const capital = Array.isArray(raw.capital) && raw.capital.length ? raw.capital.join(", ") : null;
  const parts = [
    `${raw.name.official || raw.name.common} is a ${kind} in ${continent}${raw.subregion ? ` (${raw.subregion})` : ""}.`,
  ];
  if (capital) parts.push(`Its capital${raw.capital.length > 1 ? "s" : ""} ${capital.length > 1 ? "are" : "is"} ${capital}.`);
  const languages = raw.languages ? Object.values(raw.languages) : [];
  if (languages.length) parts.push(`Languages recorded for this entry: ${languages.join(", ")}.`);
  if (populationEntry) {
    parts.push(`Population recorded in the source dataset (${populationEntry.year}): ${populationEntry.value.toLocaleString("en-US")}.`);
  }
  if (raw.area) parts.push(`Area recorded in the source dataset: ${Number(raw.area).toLocaleString("en-US")} km².`);
  return parts.join(" ");
}

async function main() {
  ensureLocalDbDir();
  console.log("Fetching country dataset…");
  const rawCountries = await fetchJson(COUNTRIES_URL, "Country dataset");
  if (!Array.isArray(rawCountries) || !rawCountries.length) throw new Error("Country dataset is empty or malformed.");
  console.log(`Fetched ${rawCountries.length} records.`);

  const populationByCca3 = await fetchPopulation();

  console.log("Seeding continents…");
  for (const c of CONTINENTS) await upsertContinent(c);

  const takenSlugs = new Set();
  const slugByCca3 = new Map();
  const rawByCca3 = new Map();
  let seeded = 0;

  for (const raw of rawCountries) {
    const name = raw.name?.common || raw.cca3;
    if (!name || !raw.cca3) continue;
    const slug = uniqueSlug(name, takenSlugs);
    slugByCca3.set(raw.cca3, slug);
    rawByCca3.set(raw.cca3, raw);
    const continentSlug = mapContinent(raw.region, raw.subregion);
    const populationEntry = populationByCca3.get(raw.cca3) ?? null;
    const population = populationEntry ? populationEntry.value : null;
    const currencies =
      raw.currencies && !Array.isArray(raw.currencies)
        ? Object.entries(raw.currencies).map(([code, v]) => ({ code, name: v?.name || code, symbol: v?.symbol || "" }))
        : [];
    const tags = [];
    for (const [tag, codes] of Object.entries(TAGS_BY_CCA3)) {
      if (codes.includes(raw.cca3)) tags.push(tag);
    }
    if (raw.landlocked) tags.push("landlocked");
    if (Array.isArray(raw.borders) && raw.borders.length === 0 && raw.cca3 !== "ATA") tags.push("island");

    await upsertCountry({
      slug,
      name,
      officialName: raw.name?.official || null,
      cca2: raw.cca2 || null,
      cca3: raw.cca3,
      continentSlug,
      subregion: raw.subregion || "",
      capital: Array.isArray(raw.capital) ? raw.capital.join(", ") : (raw.capital || ""),
      population,
      areaKm2: raw.area ? Number(raw.area) : null,
      lat: Array.isArray(raw.latlng) ? Number(raw.latlng[0]) : null,
      lng: Array.isArray(raw.latlng) ? Number(raw.latlng[1]) : null,
      languages: raw.languages ? Object.values(raw.languages) : [],
      currencies,
      borders: Array.isArray(raw.borders) ? raw.borders : [],
      landlocked: Boolean(raw.landlocked),
      independent: Boolean(raw.independent),
      unMember: Boolean(raw.unMember),
      status: raw.status || null,
      flagPng: raw.cca2 ? flagUrl(raw.cca2, 640) : null,
      tags,
      description: describeCountry(raw, continentSlug, populationEntry),
    });
    seeded += 1;
  }
  console.log(`Seeded ${seeded} country records.`);

  console.log("Seeding media library…");
  for (const m of LANDSCAPE_MEDIA) {
    await upsertMedia({
      slug: m.slug,
      title: m.title,
      altText: m.altText,
      imageUrl: photoUrl(m.imageId, 1400),
      sourceUrl: null,
      // Attribution intentionally null: no verified records exist yet (see README).
      photographer: null,
      license: null,
      attribution: null,
      countrySlug: m.countryCca3 ? (slugByCca3.get(m.countryCca3) || null) : null,
      category: m.category,
    });
  }
  let flagMedia = 0;
  for (const code of FLAG_MEDIA_CCA3) {
    const raw = rawByCca3.get(code);
    const slug = slugByCca3.get(code);
    if (!raw?.cca2 || !slug) continue;
    await upsertMedia({
      slug: `flag-${code.toLowerCase()}`,
      title: `Flag of ${raw.name.common}`,
      altText: `National flag of ${raw.name.common}`,
      imageUrl: flagUrl(raw.cca2, 640),
      sourceUrl: "https://flagcdn.com",
      photographer: null,
      license: null,
      attribution: null,
      countrySlug: slug,
      category: "flag",
    });
    flagMedia += 1;
  }
  console.log(`Seeded ${LANDSCAPE_MEDIA.length} landscape/cultural media + ${flagMedia} flag media.`);

  console.log("Seeding signature-attraction photographs per country…");
  let attractionMedia = 0;
  for (const slug of Object.keys(COUNTRY_VERIFIED_PHOTOS)) {
    const photo = countryVerifiedPhoto(slug);
    if (!photo?.imageUrl) continue;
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
    attractionMedia += 1;
  }
  console.log(`Seeded ${attractionMedia} signature-attraction photographs.`);

  console.log("Seeding stories…");
  for (const s of STORIES) await upsertStory(s);
  console.log(`Seeded ${STORIES.length} stories.`);

  const stats = await getStats();
  console.log("Database statistics:", stats);
  console.log("Seed complete.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
