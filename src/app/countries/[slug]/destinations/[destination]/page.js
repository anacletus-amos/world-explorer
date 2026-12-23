import PlaceDetailPage from "@/components/country/PlaceDetailPage.js";
import { placeMetadata } from "@/lib/place-metadata.js";
import { placeStaticParams } from "@/lib/country-static-params.js";

export const revalidate = 3600;
export async function generateStaticParams() { return placeStaticParams("destination"); }
export async function generateMetadata({ params }) { return placeMetadata(params, "destination"); }

export default async function Page({ params }) {
  const { slug, destination } = await params;
  return <PlaceDetailPage countrySlug={slug} type="destination" slug={destination} />;
}
