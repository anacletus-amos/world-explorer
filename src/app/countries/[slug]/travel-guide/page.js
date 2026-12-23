import CountrySectionPage from "@/components/country/CountrySectionPage.js";
import { countrySectionMetadata } from "@/lib/country-metadata.js";
import { countryStaticParams } from "@/lib/country-static-params.js";

export const revalidate = 3600;
export async function generateStaticParams() { return countryStaticParams(); }
export async function generateMetadata({ params }) { return countrySectionMetadata(params, "travel-guide"); }

export default async function Page({ params }) {
  const { slug } = await params;
  return <CountrySectionPage countrySlug={slug} section="travel-guide" />;
}
