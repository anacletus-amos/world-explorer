import PlaceDetailPage from "@/components/country/PlaceDetailPage.js";
import { placeMetadata } from "@/lib/place-metadata.js";
import { capitalStaticParams } from "@/lib/country-static-params.js";

export const revalidate = 3600;
export async function generateStaticParams() { return capitalStaticParams(); }
export async function generateMetadata({ params }) { return placeMetadata(params, "city"); }

export default async function Page({ params }) {
  const { slug, city } = await params;
  return <PlaceDetailPage countrySlug={slug} type="city" slug={city} />;
}
