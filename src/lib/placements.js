/**
 * Media placement taxonomy. A placement says exactly where an image is used
 * (page route + section), independently of whether it is also eligible for
 * the Global Gallery. One media record can have many placements; no image
 * file is ever duplicated.
 */
export const PLACEMENT_LOCATIONS = [
  { value: "homepage_hero", label: "Homepage hero", route: "/", section: "home-hero", role: "hero", countryRequired: false },
  { value: "homepage_featured", label: "Homepage featured section", route: "/", section: "homepage-featured", role: "card", countryRequired: false },
  { value: "homepage_country_cards", label: "Homepage country cards", route: "/", section: "homepage-country-cards", role: "card", countryRequired: false },
  { value: "homepage_destination_cards", label: "Homepage destination cards", route: "/", section: "homepage-destination-cards", role: "card", countryRequired: false },
  { value: "country_hero", label: "Country hero", route: "/countries/{country}", section: "country-hero", role: "hero", countryRequired: true },
  { value: "country_overview", label: "Country overview", route: "/countries/{country}", section: "country-overview", role: "card", countryRequired: true },
  { value: "country_destinations", label: "Country destinations", route: "/countries/{country}/destinations", section: "destinations-collection", role: "card", countryRequired: true },
  { value: "country_cities", label: "Country cities", route: "/countries/{country}/cities", section: "cities-collection", role: "card", countryRequired: true },
  { value: "country_culture", label: "Country culture", route: "/countries/{country}/culture", section: "culture-collection", role: "card", countryRequired: true },
  { value: "country_history", label: "Country history", route: "/countries/{country}/history", section: "history-collection", role: "card", countryRequired: true },
  { value: "country_attractions", label: "Country attractions", route: "/countries/{country}/attractions", section: "attractions-collection", role: "card", countryRequired: true },
  { value: "country_wildlife", label: "Country wildlife", route: "/countries/{country}/wildlife", section: "wildlife-collection", role: "card", countryRequired: true },
  { value: "country_nature", label: "Country nature", route: "/countries/{country}/nature", section: "nature-collection", role: "card", countryRequired: true },
  { value: "country_food", label: "Country food", route: "/countries/{country}/food", section: "food-collection", role: "card", countryRequired: true },
  { value: "country_gallery", label: "Country gallery", route: "/countries/{country}/gallery", section: "country-gallery", role: "gallery", countryRequired: true },
  { value: "destination_hero", label: "Destination hero", route: "/countries/{country}/destinations/{place}", section: "destination-hero", role: "hero", countryRequired: true },
  { value: "destination_content", label: "Destination content", route: "/countries/{country}/destinations/{place}", section: "destination-content", role: "card", countryRequired: true },
  { value: "destination_gallery", label: "Destination gallery", route: "/countries/{country}/destinations/{place}", section: "destination-gallery", role: "gallery", countryRequired: true },
  { value: "global_gallery", label: "Global Gallery", route: "/gallery", section: "global-gallery", role: "gallery", countryRequired: false },
  { value: "footer_promotional", label: "Footer / promotional", route: "/", section: "footer-promotional", role: "background", countryRequired: false },
];

export const IMAGE_ROLES = ["hero", "card", "thumbnail", "background", "gallery"];

export const PLACEMENT_VERIFICATION = ["verified", "pending", "unverified"];

export function placementLocation(value) {
  return PLACEMENT_LOCATIONS.find((p) => p.value === value) || null;
}

export function placementRoute(location, { countrySlug = "", placeSlug = "" } = {}) {
  const def = placementLocation(location);
  if (!def) return "";
  return def.route
    .replace("{country}", countrySlug || "")
    .replace("{place}", placeSlug || "")
    .replace(/\/+$/, "") || "/";
}

export function placementLabel(value) {
  return placementLocation(value)?.label || value;
}

/** Auto placements created for a media asset (always idempotent). */
export function autoPlacementsFor(media) {
  const list = [
    {
      placementLocation: "global_gallery",
      countrySlug: null,
      pageRoute: "/gallery",
      sectionIdentifier: "global-gallery",
      imageRole: "gallery",
      isGlobal: true,
    },
  ];
  if (!media.countrySlug) return list;
  const categoryLocation = {
    wildlife: "country_wildlife",
    culture: "country_culture",
    heritage: "country_history",
    food: "country_food",
    nature: "country_nature",
    landscape: "country_nature",
    coast: "country_nature",
    city: "country_cities",
    flag: "country_hero",
  }[media.category] || "country_overview";
  const def = placementLocation(categoryLocation);
  list.push({
    placementLocation: categoryLocation,
    countrySlug: media.countrySlug,
    pageRoute: placementRoute(categoryLocation, { countrySlug: media.countrySlug }),
    sectionIdentifier: def?.section || "country-overview",
    imageRole: def?.role || "card",
    isGlobal: false,
  });
  if (media.category !== "flag") {
    list.push({
      placementLocation: "country_gallery",
      countrySlug: media.countrySlug,
      pageRoute: `/countries/${media.countrySlug}/gallery`,
      sectionIdentifier: "country-gallery",
      imageRole: "gallery",
      isGlobal: false,
    });
  }
  return list;
}
