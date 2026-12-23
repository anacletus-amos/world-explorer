import { notFound } from "next/navigation";
import CountryNav from "@/components/country/CountryNav.js";
import CountryFooter from "@/components/country/CountryFooter.js";
import { getCountryCached } from "@/lib/country-data.js";

export const revalidate = 3600;

/**
 * Country shell: shared navigation and country-specific official-resource
 * footer for the overview and all ten subpages. Cached via ISR; admin
 * mutations invalidate it on demand.
 */
export default async function CountryLayout({ children, params }) {
  const { slug } = await params;
  const country = await getCountryCached(slug);
  if (!country) notFound();
  return (
    <>
      <CountryNav countrySlug={country.slug} countryName={country.name} />
      {children}
      <CountryFooter country={country} />
    </>
  );
}
