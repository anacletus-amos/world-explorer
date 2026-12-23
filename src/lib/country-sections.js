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
