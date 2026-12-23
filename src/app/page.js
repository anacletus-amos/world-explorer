import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Compass, Map as MapIcon } from "lucide-react";
import HeroSlideshow from "@/components/hero/HeroSlideshow.js";
import Carousel from "@/components/carousel/Carousel.js";
import SearchBar from "@/components/search/SearchBar.js";
import OfficialResources from "@/components/sections/OfficialResources.js";
import { CountryCard, ContentCard, SectionHead, ContinentTile } from "@/components/cards/Cards.js";
import { listCountries, listContinentsWithCounts, listMedia, listStories, getStats } from "@/lib/db/queries.js";
import { HEROES, PHOTO, photoUrl } from "@/lib/images.js";

export const revalidate = 3600;

async function safe(fn, fallback) {
  try { return await fn(); } catch { return fallback; }
}

export default async function HomePage() {
  const [popular, nature, culture, heritage, food, wildlife, continents, media, stories, stats] = await Promise.all([
    safe(() => listCountries({ sort: "population_desc", limit: 8 }), { data: [] }),
    safe(() => listCountries({ tag: "nature", limit: 8 }), { data: [] }),
    safe(() => listCountries({ tag: "culture", limit: 8 }), { data: [] }),
    safe(() => listCountries({ tag: "heritage", limit: 8 }), { data: [] }),
    safe(() => listCountries({ tag: "food", limit: 8 }), { data: [] }),
    safe(() => listCountries({ tag: "wildlife", limit: 8 }), { data: [] }),
    safe(() => listContinentsWithCounts(), []),
    safe(() => listMedia({ limit: 6 }), { data: [] }),
    safe(() => listStories({ limit: 3 }), { data: [] }),
    safe(() => getStats(), null),
  ]);

  const hasData = (popular.data?.length || 0) > 0;

  return (
    <>
      <HeroSlideshow
        slides={HEROES.home}
        eyebrow="World Explorer"
        title="Discover the Planet."
        lead="Explore places across seven continents — their landscapes, cultures, histories, cuisines and wildlife — with photography and stories that reward curiosity."
        typingPhrases={[
          "Explore the World's Destinations.",
          "Discover Cultures and Traditions.",
          "Experience Nature and Wildlife.",
          "Explore History and Heritage.",
        ]}
        primaryCta={{ href: "/explore", label: "Start exploring" }}
        secondaryCta={{ href: "/countries", label: "Browse countries" }}
      />

      <section className="section section--tight" aria-label="Search">
        <div className="container">
          <div className="search-panel">
            <p className="eyebrow">Global search</p>
            <h2 style={{ fontSize: "1.7rem" }}>Where does your curiosity point?</h2>
            <SearchBar />
            <div className="chip-row" style={{ marginTop: "1.1rem" }} aria-label="Popular searches">
              <span style={{ color: "var(--muted)", fontSize: "0.9rem", alignSelf: "center" }}>Popular:</span>
              <Link className="chip" href="/search?q=Switzerland">Switzerland</Link>
              <Link className="chip" href="/countries?continent=africa">Africa</Link>
              <Link className="chip" href="/gallery?category=landscape">Landscapes</Link>
              <Link className="chip" href="/stories">Learning stories</Link>
            </div>
            {stats ? (
              <p style={{ color: "var(--muted)", marginTop: "1rem", marginBottom: 0 }}>
                <strong style={{ color: "var(--ink)" }}>{stats.countries}</strong> places in the directory ·{" "}
                <strong style={{ color: "var(--ink)" }}>{stats.sovereignStates}</strong> sovereign states ·{" "}
                <strong style={{ color: "var(--ink)" }}>{stats.stories}</strong> learning stories ·{" "}
                <strong style={{ color: "var(--ink)" }}>{stats.media}</strong> photographs
              </p>
            ) : null}
          </div>
          {!hasData ? (
            <div className="empty-state" style={{ marginTop: "1.2rem" }}>
              <h3>Directory not seeded yet</h3>
              <p>No country records are loaded. Run <code>npm run seed</code> to import the verified country dataset (takes under a minute), then refresh.</p>
            </div>
          ) : null}
        </div>
      </section>

      <section className="section" aria-label="Popular destinations">
        <div className="container">
          <SectionHead
            eyebrow="Popular destinations"
            title="Most explored places"
            lead="The most populous places in our directory — a window onto the scale and diversity of human geography."
            actionHref="/countries?sort=population"
            actionLabel="View all countries"
          />
          {popular.data.length ? (
            <div className="card-grid">
              {popular.data.slice(0, 6).map((c) => <CountryCard key={c.slug} country={c} />)}
            </div>
          ) : <div className="empty-state"><p>No destinations loaded yet.</p></div>}
        </div>
      </section>

      <section className="section section--sand" aria-label="Explore by continent">
        <div className="container">
          <SectionHead
            eyebrow="Explore by continent"
            title="Seven continents, one planet"
            lead="Counts below come directly from the World Explorer database — sovereign states and territories are listed separately on each country page."
            actionHref="/explore"
            actionLabel="Open the explorer"
          />
          <div className="continent-grid">
            {continents.map((c) => <ContinentTile key={c.slug} continent={c} />)}
          </div>
        </div>
      </section>

      <section className="section" aria-label="Natural wonders">
        <div className="container">
          <div className="split" style={{ marginBottom: "2.2rem" }}>
            <div className="split__media">
              <Image src={photoUrl(PHOTO.mountainLake, 1200)} alt="Alpine mountain lake" fill sizes="(max-width: 1024px) 100vw, 50vw" />
            </div>
            <div>
              <p className="eyebrow">Natural wonders</p>
              <h2 style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.6rem)" }}>Landscapes that teach you to look</h2>
              <p style={{ color: "var(--muted)" }}>
                From island states to landlocked mountain countries, physical geography shapes everything else —
                where people settle, what grows, and how cultures adapt. Start with the terrain.
              </p>
              <Link href="/explore" className="btn btn--accent">Explore nature <ArrowRight size={17} aria-hidden="true" /></Link>
            </div>
          </div>
          {nature.data.length ? (
            <Carousel label="Natural wonders countries">
              {nature.data.map((c) => <CountryCard key={c.slug} country={c} />)}
            </Carousel>
          ) : null}
        </div>
      </section>

      <section className="section section--sea" aria-label="Culture and heritage highlights">
        <div className="container">
          <SectionHead
            eyebrow="Culture & heritage"
            title="Living cultures, layered histories"
            lead="Heritage is not only monuments — it is language, craft, festival and memory carried by communities today."
          />
          {culture.data.length ? (
            <Carousel label="Cultural highlights">
              {culture.data.map((c) => <CountryCard key={c.slug} country={c} />)}
            </Carousel>
          ) : null}
          <div style={{ marginTop: "2.4rem" }}>
            <h3 style={{ fontSize: "1.5rem" }}>Monuments &amp; memory</h3>
            {heritage.data.length ? (
              <Carousel label="Heritage countries">
                {heritage.data.map((c) => <CountryCard key={c.slug} country={c} />)}
              </Carousel>
            ) : <p>No heritage-tagged countries loaded yet.</p>}
          </div>
        </div>
      </section>

      <section className="section section--sand" aria-label="Food and wildlife">
        <div className="container">
          <SectionHead
            eyebrow="Food & wildlife"
            title="Taste a place, then go and see it"
            lead="Cuisines follow climate and trade routes; wildlife follows habitat. Both reward travellers who arrive informed."
            actionHref="/food"
            actionLabel="Food & cuisine"
          />
          {food.data.length ? (
            <Carousel label="Food countries">
              {food.data.map((c) => <CountryCard key={c.slug} country={c} />)}
            </Carousel>
          ) : null}
          <div style={{ marginTop: "2.4rem" }}>
            <SectionHead eyebrow="Biodiversity" title="Wild places" actionHref="/explore" actionLabel="Explore nature" />
            {wildlife.data.length ? (
              <Carousel label="Wildlife countries">
                {wildlife.data.map((c) => <CountryCard key={c.slug} country={c} />)}
              </Carousel>
            ) : null}
          </div>
        </div>
      </section>

      <section className="section" aria-label="Photography preview">
        <div className="container">
          <SectionHead
            eyebrow="Global gallery"
            title="Photography from the road"
            lead="A growing collection of landscape and travel photography. Attribution is shown exactly as recorded in our media library."
            actionHref="/gallery"
            actionLabel="Open the gallery"
          />
          {media.data.length ? (
            <div className="card-grid">
              {media.data.filter((m) => m.category !== "flag").slice(0, 3).map((m) => (
                <ContentCard key={m.slug} href="/gallery" imageUrl={m.imageUrl} title={m.title} description={m.altText} badge={m.category} />
              ))}
            </div>
          ) : <div className="empty-state"><p>No photographs loaded yet — run the seed script.</p></div>}
        </div>
      </section>

      <section className="section section--sand" aria-label="Learning stories">
        <div className="container">
          <SectionHead
            eyebrow="Stories & learning"
            title="Learn the planet, one idea at a time"
            lead="Short, sourced explainers on geography, heritage and food culture for curious travellers and students."
            actionHref="/stories"
            actionLabel="All stories"
          />
          {stories.data.length ? (
            <div className="card-grid">
              {stories.data.map((s) => (
                <ContentCard key={s.slug} href={`/stories/${s.slug}`} imageUrl={s.heroImage} title={s.title} description={s.excerpt} badge={s.category} />
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section className="section" aria-label="Official tourism resources">
        <div className="container">
          <SectionHead
            eyebrow="Official resources"
            title="Explore official tourism resources"
            lead="Government and intergovernmental organisations worth checking before you travel — visa rules, safety and conservation guidance start here."
          />
          <OfficialResources />
        </div>
      </section>

      <section className="section section--sea" aria-label="Start exploring">
        <div className="container" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "2rem", flexWrap: "wrap" }}>
          <div style={{ maxWidth: 640 }}>
            <p className="eyebrow" style={{ color: "#f3d68a" }}>Begin anywhere</p>
            <h2 style={{ fontSize: "clamp(1.9rem, 4vw, 2.8rem)" }}>Open the map and choose a direction</h2>
            <p>Every marker is a real place with a real country page — geography, languages, currencies and travel context, sourced from open data.</p>
          </div>
          <div style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap" }}>
            <Link href="/explore#world-map" className="btn btn--gold"><MapIcon size={18} aria-hidden="true" /> Open world map</Link>
            <Link href="/travel-guide" className="btn btn--outline"><Compass size={18} aria-hidden="true" /> Travel guide</Link>
          </div>
        </div>
      </section>
    </>
  );
}
