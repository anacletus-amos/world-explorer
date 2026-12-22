import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import HeroSlideshow from "@/components/hero/HeroSlideshow.js";
import Carousel from "@/components/carousel/Carousel.js";
import { CountryCard, SectionHead } from "@/components/cards/Cards.js";
import { listCountries } from "@/lib/db/queries.js";
import { HEROES, photoUrl } from "@/lib/images.js";

async function safe(fn, fallback) {
  try { return await fn(); } catch { return fallback; }
}

/**
 * Shared layout for editorial theme pages (culture, heritage, food…).
 * Content is country records carrying an editorial tag in the database —
 * the tag reflects a curated categorisation, never an invented fact about a place.
 */
export default async function TagPage({
  heroKey,
  eyebrow,
  heroTitle,
  lead,
  primaryCta,
  tag,
  tagLabel,
  introTitle,
  introParagraphs = [],
  featureImageId,
  featureAlt,
  featureTitle,
  featureText,
  sea = false,
}) {
  const tagged = await safe(() => listCountries({ tag, limit: 12 }), { data: [] });
  const more = await safe(() => listCountries({ limit: 8, sort: "population_desc" }), { data: [] });

  return (
    <>
      <HeroSlideshow
        slides={HEROES[heroKey] || HEROES.home}
        eyebrow={eyebrow}
        title={heroTitle}
        lead={lead}
        primaryCta={primaryCta}
        secondaryCta={{ href: "/countries", label: "Browse all countries" }}
        compact
      />

      <section className="section">
        <div className="container">
          <div className="split" style={{ marginBottom: "2.6rem" }}>
            <div>
              <p className="eyebrow">{tagLabel}</p>
              <h2 style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.6rem)" }}>{introTitle}</h2>
              {introParagraphs.map((p, i) => <p key={i} style={{ color: "var(--muted)" }}>{p}</p>)}
              <Link href={`/countries?tag=${tag}`} className="btn btn--accent">
                View all {tagLabel.toLowerCase()} countries <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
            {featureImageId ? (
              <div className="split__media">
                <Image src={photoUrl(featureImageId, 1200)} alt={featureAlt || ""} fill sizes="(max-width: 1024px) 100vw, 50vw" />
              </div>
            ) : null}
          </div>

          <SectionHead
            eyebrow={tagLabel}
            title={`Countries organised around ${tagLabel.toLowerCase()}`}
            lead="Each card opens a full country page: capital, languages, currency, geography and recorded facts."
            actionHref={`/countries?tag=${tag}`}
            actionLabel="View all"
          />
          {tagged.data.length ? (
            <Carousel label={`${tagLabel} countries`}>
              {tagged.data.map((c) => <CountryCard key={c.slug} country={c} />)}
            </Carousel>
          ) : (
            <div className="empty-state">
              <h3>No {tagLabel.toLowerCase()} countries loaded yet</h3>
              <p>Run <code>npm run seed</code> to populate the directory.</p>
            </div>
          )}
        </div>
      </section>

      <section className={`section ${sea ? "section--sea" : "section--sand"}`}>
        <div className="container">
          <SectionHead
            eyebrow="Keep exploring"
            title="More places, by population"
            lead="The largest places in the directory — a quick way to discover somewhere new."
            actionHref="/countries?sort=population"
            actionLabel="All countries"
          />
          {more.data.length ? (
            <Carousel label="More countries">
              {more.data.map((c) => <CountryCard key={c.slug} country={c} />)}
            </Carousel>
          ) : null}
          {featureTitle ? (
            <div className="prose" style={{ marginTop: "2.4rem" }}>
              <h2 style={{ fontSize: "1.6rem" }}>{featureTitle}</h2>
              <p style={{ color: sea ? "#cfded9" : undefined }}>{featureText}</p>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
