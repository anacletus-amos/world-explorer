/**
 * Country page architecture: one definition drives the navigation, the
 * route metadata, the admin section choices and the media-to-section mapping.
 */
export const COUNTRY_SECTIONS = [
  {
    slug: "destinations",
    label: "Destinations",
    title: "Destinations",
    intro: "Famous, natural, cultural, historical, coastal and island destinations recorded for this country.",
    mediaCategories: ["landscape", "coast", "nature"],
    placeType: "destination",
  },
  {
    slug: "cities",
    label: "Cities",
    title: "Cities",
    intro: "The capital, major cities, and cultural or coastal cities recorded for this country.",
    mediaCategories: ["city"],
    placeType: "city",
  },
  {
    slug: "culture",
    label: "Culture",
    title: "Culture & People",
    intro: "Languages, communities, traditions, crafts, music and living cultural heritage.",
    mediaCategories: ["culture"],
  },
  {
    slug: "history",
    label: "History",
    title: "History & Heritage",
    intro: "Historical periods, personalities, monuments and heritage sites.",
    mediaCategories: ["heritage"],
  },
  {
    slug: "attractions",
    label: "Attractions",
    title: "Attractions",
    intro: "Landmarks, museums, monuments, spiritual sites and natural attractions.",
    mediaCategories: ["heritage", "city"],
    placeType: "attraction",
  },
  {
    slug: "wildlife",
    label: "Wildlife",
    title: "Wildlife",
    intro: "Mammals, birds, reptiles, marine life and the parks and reserves that protect them.",
    mediaCategories: ["wildlife"],
  },
  {
    slug: "nature",
    label: "Nature",
    title: "Nature & Landscapes",
    intro: "Mountains, forests, lakes, rivers, coasts and protected landscapes.",
    mediaCategories: ["nature", "landscape", "coast"],
  },
  {
    slug: "food",
    label: "Food",
    title: "Food & Cuisine",
    intro: "Dishes, ingredients, markets and food traditions recorded for this country.",
    mediaCategories: ["food"],
  },
  {
    slug: "gallery",
    label: "Gallery",
    title: "Country Gallery",
    intro: "Photography assigned to this country in the media library.",
    mediaCategories: [],
  },
  {
    slug: "travel-guide",
    label: "Travel Guide",
    title: "Travel Guide",
    intro: "Practical context, official resources and what to check before you travel.",
    mediaCategories: [],
  },
];

export const COUNTRY_SECTION_SLUGS = COUNTRY_SECTIONS.map((s) => s.slug);

export function countrySection(slug) {
  return COUNTRY_SECTIONS.find((s) => s.slug === slug) || null;
}

/** Page-specific hero heading: always names the country (never a bare section word). */
export function countrySectionHeroTitle(sectionSlug, countryName) {
  const templates = {
    destinations: `Discover ${countryName}'s Destinations`,
    cities: `Discover ${countryName}'s Cities`,
    culture: `Explore ${countryName}'s Culture and People`,
    history: `Explore ${countryName}'s History`,
    attractions: `Discover ${countryName}'s Attractions`,
    wildlife: `Discover ${countryName}'s Wildlife`,
    nature: `Explore ${countryName}'s Natural Wonders`,
    food: `Taste ${countryName}'s Food and Cuisine`,
    gallery: `${countryName} in Pictures`,
    "travel-guide": `Travel Guide to ${countryName}`,
  };
  return templates[sectionSlug] || `Explore ${countryName}`;
}

/** Country-specific hero lead, composed only from recorded country facts. */
export function countrySectionHeroLead(country, sectionSlug) {
  const name = country.name;
  const langs = Array.isArray(country.languages) ? country.languages : [];
  const langNote = langs.length && langs.length <= 3
    ? ` Languages recorded for ${name} include ${langs.join(", ")}.`
    : langs.length > 3
      ? ` ${langs.length} languages are recorded for ${name} in our dataset.`
      : "";
  const leads = {
    destinations: `Famous, natural, cultural, historical and coastal destinations recorded for ${name} — open any entry for its own page.`,
    cities: `Explore the cities and communities of ${name}, from its capital${country.capital ? `, ${country.capital}` : ""} to the places recorded in our directory.`,
    culture: `Explore the traditions, languages, communities, music and living heritage of ${name}.${langNote}`,
    history: `Discover the historical events, monuments and heritage sites that have shaped ${name}.`,
    attractions: `Explore the landmarks, historic sites and natural attractions recorded for ${name}.`,
    wildlife: `Explore ${name}'s mammals, birds and protected habitats. Every photograph here is assigned to ${name} in our media library.`,
    nature: `Mountains, forests, lakes, rivers, coasts and protected landscapes across ${name}${country.landlocked ? " — a landlocked country, so its landscapes are entirely inland" : ""}.`,
    food: `Dishes, ingredients, markets and food traditions recorded for ${name}.`,
    gallery: `Photographs of ${name}'s landscapes, cities, wildlife, culture and heritage. Only images assigned to ${name} appear here.`,
    "travel-guide": `Practical context and verified official resources before you travel to ${name}${country.capital ? `, whose capital is ${country.capital}` : ""}.`,
  };
  return leads[sectionSlug] || `Explore ${name}.`;
}

/** Overview hero identity for a country page. */
export function countryOverviewHero(country) {
  const langs = Array.isArray(country.languages) ? country.languages : [];
  const langNote = langs.length && langs.length <= 3
    ? ` Languages recorded include ${langs.join(", ")}.`
    : langs.length > 3
      ? ` ${langs.length} languages are recorded in our dataset.`
      : "";
  return {
    title: `Explore ${country.name}`,
    lead: `Discover ${country.name}'s landscapes, cities, cultures, history and wildlife${country.capital ? ` — from its capital, ${country.capital}` : ""} — in ${country.continent}.${langNote}`,
  };
}

export function countrySectionHref(countrySlug, sectionSlug) {
  if (!sectionSlug || sectionSlug === "overview") return `/countries/${countrySlug}`;
  return `/countries/${countrySlug}/${sectionSlug}`;
}

export const PLACE_TYPES = [
  { value: "destination", label: "Destination" },
  { value: "city", label: "City" },
  { value: "attraction", label: "Attraction" },
];

export function placeTypeLabel(type) {
  return PLACE_TYPES.find((t) => t.value === type)?.label || "Place";
}

export function placeHref(countrySlug, type, slug) {
  return `/countries/${countrySlug}/${type === "city" ? "cities" : type === "destination" ? "destinations" : "attractions"}/${slug}`;
}
