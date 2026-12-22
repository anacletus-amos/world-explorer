/**
 * Continent taxonomy for World Explorer.
 * `mapContinent` translates source-dataset regions (mledoze/REST Countries
 * style: Africa, Americas, Asia, Europe, Oceania, Antarctic) into the seven
 * continents presented on the site. The Americas are split on the
 * source subregion, matching common seven-continent editorial practice.
 */
export const CONTINENTS = [
  { slug: "africa", name: "Africa", tagline: "The world's second-largest continent — vast landscapes, ancient civilisations and extraordinary biodiversity." },
  { slug: "asia", name: "Asia", tagline: "The largest continent by land and population, spanning every climate and countless cultures." },
  { slug: "europe", name: "Europe", tagline: "A continent of peninsulas and historic cities shaped by thousands of years of layered history." },
  { slug: "north-america", name: "North America", tagline: "From Arctic tundra to tropical isthmus — deserts, plains, great lakes and mountain cordilleras." },
  { slug: "south-america", name: "South America", tagline: "Home to the Andes, the Amazon basin and some of the planet's most dramatic geography." },
  { slug: "oceania", name: "Oceania", tagline: "Island nations and the Australian continent scattered across the Pacific." },
  { slug: "antarctica", name: "Antarctica", tagline: "The southernmost continent — a polar desert governed by international treaty, with no permanent population." },
];

export function mapContinent(region = "", subregion = "") {
  const r = String(region).toLowerCase();
  const s = String(subregion).toLowerCase();
  if (r === "antarctic" || r === "antarctica") return "antarctica";
  if (r === "americas") return s.includes("south") ? "south-america" : "north-america";
  if (["africa", "asia", "europe", "oceania"].includes(r)) return r;
  if (s.includes("south america")) return "south-america";
  if (s) return "north-america";
  return "oceania";
}

export function continentName(slug) {
  return CONTINENTS.find((c) => c.slug === slug)?.name || slug || "—";
}
