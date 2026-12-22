import TagPage from "@/components/sections/TagPage.js";
import { PHOTO } from "@/lib/images.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Food & Cuisine",
  description: "Food cultures from around the world — markets, ingredients and culinary traditions, country by country.",
};

export default function FoodPage() {
  return (
    <TagPage
      heroKey="food"
      eyebrow="Food & Cuisine"
      heroTitle="Taste geography: climate, soil and trade on a plate."
      lead="Why rice here and wheat there? Cuisines follow farmland, coastlines and trade routes long before they follow fashion."
      primaryCta={{ href: "/stories/everyday-food-geography", label: "Why cuisines differ" }}
      tag="food"
      tagLabel="Food"
      introTitle="Ingredients travel; cuisines adapt"
      introParagraphs={[
        "Chillies, tomatoes and potatoes crossed oceans in the last five centuries and were adopted so completely that they now seem native to cuisines an ocean away. Staples follow rainfall; preservation follows climate; flavour follows trade.",
        "Our food-tagged countries are gateways, not definitive lists — every country in the directory has a food culture worth seeking out. Open a country page, note its currency and languages, then look for its markets first when you arrive.",
      ]}
      featureImageId={PHOTO.sharedPlates}
      featureAlt="Shared plates of food on a table"
      featureTitle="Eat like a guest"
      featureText="Markets are the fastest honest introduction to a place: what grows nearby, what is celebrated, what is everyday. Eat seasonally, accept hospitality graciously, and learn the name of a dish in the local language before you ask for it."
    />
  );
}
