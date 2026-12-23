import { siteUrl } from "./format.js";

/** Schema.org BreadcrumbList for country section and place pages. */
export function breadcrumbJsonLd(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.href ? { item: `${siteUrl()}${item.href}` } : {}),
    })),
  };
}

/** Schema.org type for a recorded place, with only fields we actually store. */
export function placeJsonLd({ place, country, type }) {
  const schemaType = type === "city" ? "City" : type === "attraction" ? "TouristAttraction" : "TouristDestination";
  const data = {
    "@context": "https://schema.org",
    "@type": schemaType,
    name: place.name,
    description: place.description || place.summary || undefined,
    url: `${siteUrl()}/countries/${country.slug}/${type === "city" ? "cities" : type === "destination" ? "destinations" : "attractions"}/${place.slug}`,
    containedInPlace: { "@type": "Country", name: country.name },
  };
  if (Number.isFinite(Number(place.lat)) && Number.isFinite(Number(place.lng))) {
    data.geo = { "@type": "GeoCoordinates", latitude: Number(place.lat), longitude: Number(place.lng) };
  }
  return data;
}
