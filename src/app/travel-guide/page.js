import Link from "next/link";
import Image from "next/image";
import { Camera, Compass, Globe, Leaf, ShieldCheck } from "lucide-react";
import HeroSlideshow from "@/components/hero/HeroSlideshow.js";
import OfficialResources from "@/components/sections/OfficialResources.js";
import { SectionHead } from "@/components/cards/Cards.js";
import { HEROES, PHOTO, photoUrl } from "@/lib/images.js";

export const metadata = {
  title: "Travel Guide",
  description: "Practical, responsible travel guidance: plan with sourced country data, check official requirements, and travel well.",
};

const PRINCIPLES = [
  {
    icon: Globe,
    title: "Start with sourced facts",
    text: "Use each country page's recorded capital, languages and currency, then verify entry rules with official government sources — never travel guides alone.",
  },
  {
    icon: ShieldCheck,
    title: "Check official requirements",
    text: "Visas, vaccinations and safety advice change. Your own foreign ministry and the destination's immigration authority outrank any website, including this one.",
  },
  {
    icon: Leaf,
    title: "Leave places better understood",
    text: "Stay on marked paths in fragile landscapes, respect wildlife distance, and carry out everything you carry in. Heritage survives because visitors behave.",
  },
  {
    icon: Camera,
    title: "Photograph with permission",
    text: "People are not scenery. Ask before portraits, never drone over sacred or restricted sites without permits, and credit photographers when you share work.",
  },
];

export default function TravelGuidePage() {
  return (
    <>
      <HeroSlideshow
        slides={HEROES.travel}
        eyebrow="Travel Guide"
        title="Plan with context. Travel with care."
        lead="Good journeys begin long before departure — with a map, a little geography, and respect for the places and people you will meet."
        primaryCta={{ href: "/countries", label: "Browse countries" }}
        secondaryCta={{ href: "/explore#world-map", label: "Open the map" }}
        compact
      />

      <section className="section">
        <div className="container">
          <SectionHead
            eyebrow="Principles"
            title="Four habits of a good traveller"
            lead="None of this requires expertise — only attention, and checking the right sources before you go."
          />
          <div className="theme-grid">
            {PRINCIPLES.map((p) => (
              <article key={p.title} className="theme-panel">
                <span className="theme-panel__icon"><p.icon size={24} aria-hidden="true" /></span>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--sand">
        <div className="container">
          <div className="split">
            <div>
              <p className="eyebrow">Before you book</p>
              <h2 style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.6rem)" }}>A simple planning sequence</h2>
              <ol style={{ color: "var(--ink-2)", paddingLeft: "1.3rem", display: "grid", gap: "0.7rem" }}>
                <li><strong>Pick a region, then a country page here.</strong> Note capital, languages and currency.</li>
                <li><strong>Check official entry requirements</strong> with the destination and your own government.</li>
                <li><strong>Read one learning story</strong> — terrain, food geography or heritage — so the place has layers.</li>
                <li><strong>Plan light-touch.</strong> Markets, local transport and neighbourhoods reward unhurried travellers.</li>
                <li><strong>Verify and re-verify.</strong> Conditions change; official sources are the last word.</li>
              </ol>
              <div style={{ display: "flex", gap: "0.7rem", flexWrap: "wrap", marginTop: "1.2rem" }}>
                <Link href="/stories" className="btn btn--accent">Read learning stories</Link>
                <Link href="/gallery" className="btn btn--ghost">Browse photography</Link>
              </div>
            </div>
            <div className="split__media">
              <Image src={photoUrl(PHOTO.canoeLake, 1200)} alt="Canoe on a calm lake beneath mountains" fill sizes="(max-width: 1024px) 100vw, 50vw" />
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-label="Official resources">
        <div className="container">
          <SectionHead
            eyebrow="Official resources"
            title="Check before you go"
            lead="Intergovernmental and official destination organisations. These links are references, not endorsements or partnerships."
          />
          <OfficialResources />
          <p style={{ color: "var(--muted)", marginTop: "1.4rem" }}>
            <Compass size={16} aria-hidden="true" style={{ verticalAlign: "text-bottom" }} />{" "}
            Ready to choose a place? <Link href="/destinations">Browse destinations</Link> or{" "}
            <Link href="/search">search the directory</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
