import TagPage from "@/components/sections/TagPage.js";
import { PHOTO } from "@/lib/images.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Cultures & People",
  description: "Explore the world's cultures and peoples — languages, traditions and communities recorded country by country.",
};

export default function CulturesPage() {
  return (
    <TagPage
      heroKey="cultures"
      eyebrow="Cultures & People"
      heroTitle="Culture is lived, not performed for visitors."
      lead="Languages, crafts, festivals and everyday traditions — meet the human geography behind every country page."
      primaryCta={{ href: "#culture-countries", label: "Meet the countries" }}
      tag="culture"
      tagLabel="Culture"
      introTitle="People first, places second"
      introParagraphs={[
        "Every country page on World Explorer records the languages spoken there from our sourced dataset, because language is where culture becomes audible — in markets, schools, worship and song.",
        "Festivals and traditions vary far more than any summary can hold, so we point you to countries rather than reducing living cultures to a checklist. Start with a place, learn its languages, then go deeper with the learning stories linked below the fold.",
      ]}
      featureImageId={PHOTO.marketStall}
      featureAlt="Market stalls with colourful goods"
      featureTitle="A note on respect"
      featureText="Visit cultural sites as a guest. Ask before photographing people, dress appropriately for sacred places, and buy from local makers where possible. Our country pages give you the context; the etiquette is yours to honour."
    />
  );
}
