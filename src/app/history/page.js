import TagPage from "@/components/sections/TagPage.js";
import { PHOTO } from "@/lib/images.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "History & Heritage",
  description: "Ancient civilisations, monuments and world heritage — explore the historic countries of the World Explorer directory.",
};

export default function HistoryPage() {
  return (
    <TagPage
      heroKey="history"
      eyebrow="History & Heritage"
      heroTitle="Every monument is an argument about memory."
      lead="Amphitheatres, great walls, temple cities and sacred landscapes: countries whose pasts are written in stone — and still lived in today."
      primaryCta={{ href: "/stories/what-world-heritage-means", label: "What World Heritage means" }}
      tag="heritage"
      tagLabel="Heritage"
      introTitle="Why heritage needs care, not just admiration"
      introParagraphs={[
        "Heritage places survive because generations chose — and choose — to protect them. Visiting well means understanding that a monument is usually also a workplace, a home, a place of worship, or all three.",
        "Our heritage-tagged countries are starting points, not rankings. Follow each country page for its recorded geography and languages, then use the official resources section on the homepage to check conservation guidance before you go.",
      ]}
      featureImageId={PHOTO.tajMahal}
      featureAlt="Marble mausoleum reflected in a long pool"
      featureTitle="Go deeper"
      featureText="Read our learning story on what UNESCO World Heritage inscription actually commits a country to — protection and monitoring, not just prestige — then explore the heritage countries below."
      sea
    />
  );
}
