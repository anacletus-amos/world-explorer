import Link from "next/link";
import HeroSlideshow from "@/components/hero/HeroSlideshow.js";
import MapSection from "@/components/map/MapSection.js";
import Carousel from "@/components/carousel/Carousel.js";
import { CountryCard, SectionHead, ContinentTile } from "@/components/cards/Cards.js";
import { listCountries, listContinentsWithCounts } from "@/lib/db/queries.js";
import { HEROES } from "@/lib/images.js";

export const metadata = {
  title: "Explore — Continents, Nature & the World Map",
  description: "Explore seven continents, natural wonders and an interactive world map of countries and territories.",
};

export const revalidate = 3600;

export default async function ExplorePage() {
  let continents = [];
  let points = [];
  let nature = [];
  try {
    continents = await listContinentsWithCounts();
    const all = await listCountries({ limit: 300, sort: "name" });
    points = all.data
      .filter((c) => c.lat !== null && c.lng !== null)
      .map((c) => ({
        slug: c.slug, name: c.name, capital: c.capital, continent: c.continent, lat: c.lat, lng: c.lng,
        href: `/countries/${c.slug}`, flagPng: c.flagPng, summary: c.description ? String(c.description).slice(0, 180) : "",
      }));
    nature = (await listCountries({ tag: "nature", limit: 8 })).data;
  } catch {
    // Empty states below explain how to seed.
  }

  return (
    <>
      <HeroSlideshow
        slides={HEROES.explore}
        eyebrow="Explore"
        title="Mountains, islands, forests, deserts — start with the land itself."
        lead="Geography first: continents, terrain and climate explain where people live, what grows, and why cultures differ."
        primaryCta={{ href: "#world-map", label: "Open the world map" }}
        secondaryCta={{ href: "/countries", label: "Browse countries" }}
        compact
      />

      <section className="section" aria-label="Continents">
        <div className="container">
          <SectionHead
            eyebrow="Continents"
            title="Choose a continent"
            lead="Record and sovereign-state counts are calculated live from the World Explorer database."
          />
          {continents.length ? (
            <div className="continent-grid">
              {continents.map((c) => <ContinentTile key={c.slug} continent={c} />)}
            </div>
          ) : (
            <div className="empty-state"><h3>Not seeded yet</h3><p>Run <code>npm run seed</code> to load country records.</p></div>
          )}
          <div className="theme-grid" style={{ marginTop: "1.4rem" }}>
            {continents.map((c) => (
              <article key={c.slug} className="theme-panel" style={{ cursor: "default" }}>
                <h3>{c.name}</h3>
                <p>{c.tagline}</p>
                <p><Link href={`/countries?continent=${c.slug}`}>Explore {c.name} countries →</Link></p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--sand" id="world-map" aria-label="Interactive world map">
        <div className="container">
          <SectionHead
            eyebrow="Interactive map"
            title="The World Explorer map"
            lead="Tap a marker to identify a place and jump to its country page. Markers use the real coordinates recorded for each country in our database."
          />
          {points.length ? (
            <MapSection points={points} height={540} />
          ) : (
            <div className="empty-state"><p>Map markers will appear once country data is seeded (<code>npm run seed</code>).</p></div>
          )}
          <p style={{ color: "var(--muted)", marginTop: "1rem" }}>
            Map tiles © OpenFreeMap contributors. Country positions are capital/centroid coordinates from the
            source dataset recorded in each country record — no boundaries are drawn or implied.
          </p>
        </div>
      </section>

      <section className="section" aria-label="Natural wonders">
        <div className="container">
          <SectionHead
            eyebrow="Natural wonders"
            title="Wild places to put on your list"
            lead="Countries tagged for exceptional natural landscapes and biodiversity in our editorial taxonomy."
            actionHref="/countries?tag=nature"
            actionLabel="All nature countries"
          />
          {nature.length ? (
            <Carousel label="Nature countries">
              {nature.map((c) => <CountryCard key={c.slug} country={c} />)}
            </Carousel>
          ) : <div className="empty-state"><p>No nature-tagged countries loaded yet.</p></div>}
        </div>
      </section>
    </>
  );
}
