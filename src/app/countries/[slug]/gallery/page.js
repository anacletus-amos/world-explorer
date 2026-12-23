import CountrySectionPage from "@/components/country/CountrySectionPage.js";
import { countrySectionMetadata } from "@/lib/country-metadata.js";
import { countryStaticParams } from "@/lib/country-static-params.js";

export const revalidate = 3600;
export async function generateStaticParams() { return countryStaticParams(); }
export async function generateMetadata({ params }) { return countrySectionMetadata(params, "gallery"); }

export default async function Page({ params, searchParams }) {
  const { slug } = await params;
  const sp = (await searchParams) || {};
  return <CountrySectionPage countrySlug={slug} section="gallery" searchParams={sp} />;
}
