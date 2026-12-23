import { COUNTRY_ATTRACTION_PHOTOS } from "./country-attractions-data.js";

/**
 * Curated remote photography (Unsplash CDN).
 *
 * The original project shipped with no image assets and no attribution
 * records, and project rules forbid inventing photographers, licences or
 * locations. These entries therefore carry ONLY a stable CDN URL and a
 * generic thematic title/alt text. Photographer, licence and attribution
 * fields are intentionally null in the media table until verified records
 * are supplied, and the UI states this honestly.
 */
function u(id, w = 1600) {
  return `https://images.unsplash.com/${id}?q=80&w=${w}&auto=format&fit=crop`;
}

export const PHOTO = {
  mountainValley: "photo-1469474968028-56623f02e42e",
  alpinePeak: "photo-1506905925346-21bda4d32df4",
  foggyHills: "photo-1470071459604-3b5ec3a7fe05",
  forest: "photo-1441974231531-c6227db76b6e",
  desertCanyon: "photo-1509316785289-025f5b846b35",
  goldenField: "photo-1472214103451-9374bd1c798e",
  coastline: "photo-1507525428034-b723cf961d3e",
  historicCity: "photo-1513635269975-59663e0ac1ad",
  parisStreets: "photo-1502602898657-3e91760cbb34",
  kyotoStreet: "photo-1493976040374-85c8e12f0c0e",
  auroraSky: "photo-1531366936337-7c912a4589a7",
  canyonRiver: "photo-1512100356356-de1b84283e18",
  desertCity: "photo-1518684079-3c830dcef090",
  toriiGate: "photo-1528164344705-47542687000d",
  whiteTownCoast: "photo-1533105079780-92b9be482077",
  pyramids: "photo-1503177119275-0aa32b3a9368",
  canoeLake: "photo-1476514525535-07fb3b4ae5f1",
  mountainRange: "photo-1464822759023-fed622ff2c3b",
  fineDining: "photo-1414235077428-338989a2e8c0",
  sharedPlates: "photo-1504674900247-0877df9cc836",
  marketStall: "photo-1533777857889-4be7c70b33f7",
  safariPlain: "photo-1547471080-7cc2caa01a7e",
  elephant: "photo-1516026672322-bc52d61a55d5",
  bigCat: "photo-1549366021-9f761d450615",
  safariVehicle: "photo-1523805009345-7448845a9e53",
  citySkyline: "photo-1480714378408-67cf0d13bc1b",
  cityStreet: "photo-1449824913935-59a10b8d2000",
  tajMahal: "photo-1524492412937-b28074a5d7da",
  greatWall: "photo-1508804185872-d7badad00f7d",
  colosseum: "photo-1552832230-c0197dd311b5",
  europeanStreet: "photo-1467269204594-9661b134dd2b",
  mountainLake: "photo-1493246507139-91e8fad9978e",
  riverBridge: "photo-1533929736458-ca588d08c8be",
  archway: "photo-1526711657229-e7e080ed7aa1",
  photo147690: "photo-1476900543704-4312b78632f8",
  cityMapper: "photo-1513639776629-7b61b0ac49cb",
  tajAlternate: "photo-1564507592333-c60657eea523",
  // Verified live (HTTP 200) signature-landmark photography.
  himalayaNepal: "photo-1544735716-392fe2489ffa",
};

export function photoUrl(id, w = 1600) {
  return u(id, w);
}

/** Page hero slide sets — thematically matched per page, never location-labelled unless generic. */
export const HEROES = {
  home: [
    { id: PHOTO.mountainValley, caption: "High mountain valleys", alt: "Sunlit mountain valley with dramatic clouds" },
    { id: PHOTO.coastline, caption: "Coastlines and islands", alt: "Tropical coastline with turquoise water" },
    { id: PHOTO.historicCity, caption: "Historic cities", alt: "Historic city architecture at dusk" },
    { id: PHOTO.goldenField, caption: "Open plains at golden hour", alt: "Golden field under a wide evening sky" },
  ],
  explore: [
    { id: PHOTO.forest, caption: "Ancient forests", alt: "Tall forest trees in soft light" },
    { id: PHOTO.desertCanyon, caption: "Deserts and canyons", alt: "Arid canyon landscape" },
    { id: PHOTO.mountainLake, caption: "Alpine lakes", alt: "Mountain lake beneath snow-capped peaks" },
    { id: PHOTO.auroraSky, caption: "Polar skies", alt: "Aurora over a winter landscape" },
  ],
  countries: [
    { id: PHOTO.mountainRange, caption: "Mountain ranges", alt: "Layered mountain ranges" },
    { id: PHOTO.canoeLake, caption: "Great lakes and rivers", alt: "Canoe on a calm mountain lake" },
    { id: PHOTO.europeanStreet, caption: "Old town streets", alt: "Historic European street" },
    { id: PHOTO.foggyHills, caption: "Highland mists", alt: "Fog rolling over green hills" },
  ],
  cultures: [
    { id: PHOTO.marketStall, caption: "Markets and gathering places", alt: "Market stalls with colourful goods" },
    { id: PHOTO.kyotoStreet, caption: "Traditional streetscapes", alt: "Traditional street in old town at evening" },
    { id: PHOTO.toriiGate, caption: "Sacred places", alt: "Torii gates in Japan" },
    { id: PHOTO.cityStreet, caption: "Everyday city life", alt: "Busy city street" },
  ],
  history: [
    { id: PHOTO.colosseum, caption: "Ancient amphitheatres", alt: "Ancient Roman amphitheatre ruins" },
    { id: PHOTO.greatWall, caption: "Great fortifications", alt: "Great Wall winding over mountains" },
    { id: PHOTO.tajMahal, caption: "Monuments of devotion", alt: "Marble mausoleum reflected in a pool" },
    { id: PHOTO.pyramids, caption: "Monuments of the ancient world", alt: "Pyramids in desert light" },
  ],
  food: [
    { id: PHOTO.fineDining, caption: "Tables worth travelling for", alt: "Elegant restaurant table setting" },
    { id: PHOTO.sharedPlates, caption: "Shared dishes", alt: "Shared plates of food on a table" },
    { id: PHOTO.marketStall, caption: "Markets of ingredients", alt: "Food market stall" },
    { id: PHOTO.goldenField, caption: "From field to table", alt: "Sunset over farmland" },
  ],
  travel: [
    { id: PHOTO.canoeLake, caption: "Slow travel", alt: "Canoe on a still lake" },
    { id: PHOTO.mountainValley, caption: "Roads to remember", alt: "Mountain valley road trip landscape" },
    { id: PHOTO.coastline, caption: "Island journeys", alt: "Island coastline" },
    { id: PHOTO.citySkyline, caption: "City breaks", alt: "Modern city skyline" },
  ],
  gallery: [
    { id: PHOTO.alpinePeak, caption: "Altitude", alt: "Snow-capped alpine peak" },
    { id: PHOTO.auroraSky, caption: "Night skies", alt: "Aurora borealis in the sky" },
    { id: PHOTO.desertCanyon, caption: "Arid light", alt: "Desert canyon in warm light" },
    { id: PHOTO.whiteTownCoast, caption: "Whitewashed coasts", alt: "White buildings above the sea" },
  ],
  stories: [
    { id: PHOTO.mountainLake, caption: "Learning from landscapes", alt: "Mountain lake landscape" },
    { id: PHOTO.archway, caption: "Reading places", alt: "Historic stone archway" },
    { id: PHOTO.foggyHills, caption: "Stories in terrain", alt: "Misty hills at dawn" },
    { id: PHOTO.europeanStreet, caption: "Streets with histories", alt: "Old European street" },
  ],
};

/** Continent hero images keyed by continent slug (generic landscapes). */
export const CONTINENT_IMAGES = {
  africa: { id: PHOTO.safariPlain, alt: "Open savanna plain" },
  asia: { id: PHOTO.greatWall, alt: "Great Wall over green mountains" },
  europe: { id: PHOTO.europeanStreet, alt: "Historic European street" },
  "north-america": { id: PHOTO.canyonRiver, alt: "River canyon landscape" },
  "south-america": { id: PHOTO.mountainValley, alt: "Andean-style mountain valley" },
  oceania: { id: PHOTO.coastline, alt: "Pacific coastline" },
  antarctica: { id: PHOTO.auroraSky, alt: "Polar sky over snow" },
};

export const MEDIA_CATEGORIES = ["landscape", "city", "heritage", "nature", "wildlife", "food", "coast", "culture", "flag"];

/**
 * Curated photographs whose subject is unambiguous from the image itself
 * (Eiffel Tower street scene = Paris; pagoda street = Kyoto). Used only as a
 * fallback when the database has no photo assigned to the country yet;
 * administrators can replace both in the media library. Every other country
 * shows an honest placeholder — never a neighbouring country's photograph.
 */
export const COUNTRY_VERIFIED_PHOTOS = {
  france: { id: PHOTO.parisStreets, title: "Street view toward the Eiffel Tower, Paris", alt: "Eiffel Tower seen from a Paris street", category: "city" },
  japan: { id: PHOTO.kyotoStreet, title: "Traditional street in Kyoto", alt: "Pagoda street in Kyoto at dusk", category: "city" },
  nepal: { id: PHOTO.himalayaNepal, title: "Himalaya high country, Nepal", alt: "Snow-capped Himalayan peaks in Nepal", category: "nature" },
  // Verified Wikimedia Commons signature-landmark photographs (with recorded
  // artist/license/source per record). See country-attractions-data.js.
  ...COUNTRY_ATTRACTION_PHOTOS,
};

export function countryVerifiedPhoto(slug) {
  const entry = COUNTRY_VERIFIED_PHOTOS[slug];
  if (!entry) return null;
  return {
    imageUrl: entry.imageUrl || (entry.id ? photoUrl(entry.id, 1600) : null),
    title: entry.title,
    altText: entry.alt,
    category: entry.category || "landscape",
    sourceUrl: entry.sourceUrl || null,
    photographer: entry.photographer || null,
    license: entry.license || null,
  };
}

/**
 * The single source of truth for a country's hero/card photograph:
 * 1. media assigned to the country in the database (`heroImage`),
 * 2. a curated verified photograph (COUNTRY_VERIFIED_PHOTOS),
 * 3. null — callers must show an honest placeholder, never another
 *    country's or a continent's photograph labelled as this country.
 */
export function countryHeroImage(country) {
  if (!country) return null;
  if (country.heroImage) return {
    imageUrl: country.heroImage,
    title: country.heroTitle || "",
    altText: country.heroAlt || country.heroTitle || "",
    photographer: country.heroPhotographer || null,
    license: country.heroLicense || null,
    sourceUrl: country.heroSourceUrl || null,
  };
  return countryVerifiedPhoto(country.slug);
}

/** Hero caption with recorded credit appended only when a credit exists. */
export function heroCaption(photo) {
  if (!photo || !photo.title) return null;
  return photo.photographer ? `${photo.title} — photo: ${photo.photographer}` : photo.title;
}

/** Flag image URL for a country (FlagCDN, verified free CDN). */
export function flagUrl(cca2, w = 640) {
  if (!cca2) return null;
  return `https://flagcdn.com/w${w}/${String(cca2).toLowerCase()}.png`;
}
