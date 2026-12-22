import Link from "next/link";
import Image from "next/image";
import { BookOpen, Camera, Globe, Landmark } from "lucide-react";
import HeroSlideshow from "@/components/hero/HeroSlideshow.js";
import { SectionHead } from "@/components/cards/Cards.js";
import { HEROES, PHOTO, photoUrl } from "@/lib/images.js";

export const metadata = {
  title: "About World Explorer",
  description: "What World Explorer is, where its country data comes from, and how photography attribution is handled.",
};

export default function AboutPage() {
  return (
    <>
      <HeroSlideshow
        slides={HEROES.home.slice(1, 3)}
        eyebrow="About"
        title="A slower kind of travel platform."
        lead="World Explorer exists to connect journeys with understanding: geography first, photography with attribution, and facts with sources."
        primaryCta={{ href: "/explore", label: "Start exploring" }}
        compact
      />

      <section className="section">
        <div className="container">
          <div className="split" style={{ alignItems: "start" }}>
            <div className="prose">
              <p className="eyebrow">Our purpose</p>
              <h2 style={{ fontSize: "2rem" }}>Tourism, geography, culture and learning — in one place</h2>
              <p>
                World Explorer is an international platform for tourism, geography, culture, history and education.
                It is built for travellers, students, teachers, researchers and anyone who believes a place is more
                interesting when you understand it.
              </p>
              <p>
                Country pages record capitals, languages, currencies, population and area from a sourced open dataset;
                sovereign states are distinguished from territories; and learning stories explain the ideas — terrain,
                tectonics, heritage, food geography — that make travel mean more.
              </p>
              <h2 style={{ fontSize: "1.6rem" }}>Data sources, stated plainly</h2>
              <ul style={{ color: "var(--ink-2)", paddingLeft: "1.3rem", display: "grid", gap: "0.5rem" }}>
                <li><strong>Country records:</strong> the public <a href="https://github.com/mledoze/countries" target="_blank" rel="noopener noreferrer">mledoze/countries</a> dataset (names, capitals, regions, languages, currencies, borders, coordinates), imported by <code>npm run seed</code>.</li>
                <li><strong>Population:</strong> Our World in Data population series (based on UN World Population Prospects), latest recorded year per country at seed time; otherwise shown as not recorded.</li>
                <li><strong>Flags:</strong> FlagCDN image service.</li>
                <li><strong>Map:</strong> MapLibre GL with OpenFreeMap tiles; markers use dataset coordinates and draw no boundaries.</li>
                <li><strong>Photography:</strong> served from the Unsplash CDN. The original project shipped no image assets or attribution records, so photographer and licence fields are left empty until verified — the gallery says so rather than inventing credits.</li>
              </ul>
              <h2 style={{ fontSize: "1.6rem" }}>How to contribute corrections</h2>
              <p>
                Content is managed through the administrator CMS linked in the footer; there is no public registration.
                If you spot an error, the fastest fix is at the source dataset for country facts, or through the project
                maintainers for editorial content.
              </p>
            </div>

            <div>
              <div className="split__media" style={{ marginBottom: "1.4rem" }}>
                <Image src={photoUrl(PHOTO.mountainValley, 1200)} alt="Mountain valley in warm evening light" fill sizes="(max-width: 1024px) 100vw, 50vw" />
              </div>
              <div className="theme-grid" style={{ gridTemplateColumns: "1fr" }}>
                <article className="theme-panel">
                  <span className="theme-panel__icon"><Globe size={24} aria-hidden="true" /></span>
                  <h3>250 records, 7 continents</h3>
                  <p>Sovereign states, territories and dependencies from the source dataset — labelled as such on every card and page.</p>
                </article>
                <article className="theme-panel">
                  <span className="theme-panel__icon"><Landmark size={24} aria-hidden="true" /></span>
                  <h3>Heritage with context</h3>
                  <p>History coverage explains conservation and living use, not just famous names — starting with our World Heritage story.</p>
                </article>
                <article className="theme-panel">
                  <span className="theme-panel__icon"><Camera size={24} aria-hidden="true" /></span>
                  <h3>Honest photography</h3>
                  <p>Attribution appears only when verified in a media record. Empty fields are shown as not recorded.</p>
                </article>
                <article className="theme-panel">
                  <span className="theme-panel__icon"><BookOpen size={24} aria-hidden="true" /></span>
                  <h3>Built for learning</h3>
                  <p>Short, evergreen stories for classrooms and journeys alike — no statistics without a named source.</p>
                </article>
              </div>
              <p style={{ marginTop: "1.2rem" }}>
                <Link href="/privacy" className="btn btn--ghost btn--sm">Privacy policy</Link>{" "}
                <Link href="/terms" className="btn btn--ghost btn--sm">Terms of use</Link>
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
