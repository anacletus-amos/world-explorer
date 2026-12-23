import { getCountryCached } from "@/lib/country-data.js";
import { countrySection, countrySectionHeroTitle } from "@/lib/country-sections.js";
import { siteUrl } from "@/lib/format.js";

/** Unique metadata for every country section page. */
export async function countrySectionMetadata(paramsPromise, sectionSlug) {
  const { slug } = await paramsPromise;
  const country = await getCountryCached(slug);
  if (!country) return { title: "Country not found" };
  const section = countrySection(sectionSlug);
  if (!section) return { title: "Section not found" };
  const title = sectionSlug === "overview" ? `Explore ${country.name}` : countrySectionHeroTitle(sectionSlug, country.name);
  const description = `${section.intro} ${country.name} is in ${country.continent}${country.capital ? `; its capital is ${country.capital}` : ""}.`;
  const path = sectionSlug === "overview" ? `/countries/${country.slug}` : `/countries/${country.slug}/${sectionSlug}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title, description, type: "website", url: `${siteUrl()}${path}`,
      images: country.heroImage
        ? [{ url: country.heroImage, alt: country.heroAlt || country.name }]
        : country.flagPng ? [{ url: country.flagPng, alt: `Flag of ${country.name}` }] : undefined,
    },
  };
}
