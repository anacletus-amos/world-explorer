import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Camera, ExternalLink } from "lucide-react";
import HeroSlideshow from "@/components/hero/HeroSlideshow.js";
import RecentlyExplored from "@/components/country/RecentlyExplored.js";
import Carousel from "@/components/carousel/Carousel.js";
import MapSection from "@/components/map/MapSection.js";
import CountrySectionLinks from "@/components/country/CountrySectionLinks.js";
import { CountryCard, SectionHead } from "@/components/cards/Cards.js";
import { getCountryCached } from "@/lib/country-data.js";
import { listRelatedCountries, listCountrySectionMedia, listGalleryMedia, listAllCountrySlugs } from "@/lib/db/queries.js";
import { countryHeroImage, heroCaption } from "@/lib/images.js";
import { countryOverviewHero } from "@/lib/country-sections.js";
import { formatArea, formatNumber, siteUrl } from "@/lib/format.js";

export const revalidate = 3600;

/**
 * Enables ISR for the country route. These are prerendered at build time;
 * every other country is generated on first request and cached, then
 * invalidated on demand when an administrator changes content.
 */
export async function generateStaticParams() {
  try {
    return (await listAllCountrySlugs()).slice(0, 24).map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  let country = null;
  try {
    country = await getCountryCached(slug);
  } catch (err) {
    console.error(`[country] metadata query failed for ${slug}:`, err?.message || err);
    throw err;
  }
  if (!country) return { title: "Country not found" };
  const title = `Explore ${country.name}`;
  const description = country.description || `Explore ${country.name}: capital ${country.capital || "—"}, geography, language, currency and travel context.`;
  return {
    title,
    description,
    alternates: { canonical: `/countries/${country.slug}` },
    openGraph: {
      title,
      description,
      type: "website",
      url: `${siteUrl()}/countries/${country.slug}`,
      images: country.heroImage
        ? [{ url: country.heroImage, alt: country.heroAlt || country.name }]
        : country.flagPng ? [{ url: country.flagPng, alt: `Flag of ${country.name}` }] : undefined,
    },
  };
}

function Fact({ term, children }) {
  return (
    <div className="fact">
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default async function CountryDetailPage({ params }) {
  const { slug } = await params;
  const country = await getCountryCached(slug).catch((err) => {
    console.error(`[country] lookup failed for ${slug}:`, err?.message || err);
    throw err;
  });
  if (!country) notFound();
  let related = [];
  let gallery = [];
  let wildlifeGallery = [];
  try {
    const [relatedResult, galleryResult, wildlifeResult] = await Promise.all([
      listRelatedCountries(country, 8),
      listGalleryMedia({ countrySlug: slug, limit: 24 }),
      listCountrySectionMedia(slug, { placement: "country_wildlife", limit: 8 }),
    ]);
    related = relatedResult;
    gallery = galleryResult.data;
    wildlifeGallery = wildlifeResult;
  } catch (err) {
    console.error(`[country] overview queries failed for ${slug}:`, err?.message || err);
    throw err;
  }

  // Hero photography is ONLY media assigned to this country (database or the
  // small verified set). No continent/generic stand-in is ever labelled as
  // this country; when nothing is assigned, PageHero shows the identity
  // gradient + flag instead of misleading photography.
  const heroPhoto = countryHeroImage(country);
  const overview = countryOverviewHero(country);
  // Hero crossfade: this country's assigned hero photo, then its other
  // assigned gallery photography (all country_slug-scoped in the database).
  const heroSlides = [];
  if (heroPhoto) heroSlides.push({ imageUrl: heroPhoto.imageUrl, imageAlt: heroPhoto.altText || "", caption: heroCaption(heroPhoto) });
  for (const m of gallery) {
    if (heroSlides.length >= 4) break;
    if (heroSlides.some((s) => s.imageUrl === m.imageUrl)) continue;
    heroSlides.push({ imageUrl: m.imageUrl, imageAlt: m.altText || m.title, caption: heroCaption(m) });
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Country",
    name: country.name,
    alternateName: country.officialName || undefined,
    url: `${siteUrl()}/countries/${country.slug}`,
    ...(country.lat !== null && country.lng !== null
      ? { geo: { "@type": "GeoCoordinates", latitude: country.lat, longitude: country.lng } }
      : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <HeroSlideshow
        imageUrl={heroPhoto?.imageUrl || null}
        imageAlt={heroPhoto?.altText || ""}
        caption={heroCaption(heroPhoto)}
        heroSlides={heroSlides.length > 1 ? heroSlides : null}
        eyebrow={`${country.continent}${country.subregion ? ` · ${country.subregion}` : ""}`}
        title={overview.title}
        lead={overview.lead}
        flagUrl={country.flagPng}
        primaryCta={{ href: `/countries/${country.slug}/destinations`, label: "Explore destinations" }}
        secondaryCta={{ href: `/countries/${country.slug}/gallery`, label: "View gallery" }}
        compact
      />

      <section className="section section--tight" style={{ paddingTop: "1.6rem" }}>
        <div className="container">
          <p style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap", alignItems: "center" }}>
            <Link href="/countries" className="btn btn--ghost btn--sm"><ArrowLeft size={16} aria-hidden="true" /> All countries</Link>
            <span className="pill" style={{ background: country.independent ? "#dcebe4" : "var(--sand)", color: country.independent ? "#14532d" : "var(--ink-2)" }}>
              {country.independent ? "Sovereign state" : "Territory / dependency"}
            </span>
            {country.unMember ? <span className="pill pill--live">UN member state</span> : null}
            {country.flagPng ? <Image src={country.flagPng} alt={`Flag of ${country.name}`} width={64} height={44} style={{ borderRadius: 6, border: "1px solid var(--line)" }} /> : null}
          </p>

          <dl className="fact-grid" style={{ marginTop: "1.4rem" }}>
            <Fact term="Capital">{country.capital || "—"}</Fact>
            <Fact term="Continent">{country.continent}<small>{country.subregion || ""}</small></Fact>
            <Fact term="Population">{country.population !== null ? formatNumber(country.population) : "Not recorded"}<small>Latest year in source dataset</small></Fact>
            <Fact term="Area">{formatArea(country.areaKm2)}</Fact>
            <Fact term="Position">{country.lat !== null ? `${country.lat.toFixed(2)}°, ${country.lng.toFixed(2)}°` : "—"}<small>Source-dataset coordinates</small></Fact>
            <Fact term="Landlocked">{country.landlocked ? "Yes" : "No"}{country.borders.length ? <small>Borders: {country.borders.join(", ")}</small> : <small>No land borders recorded</small>}</Fact>
          </dl>

          <CountrySectionLinks countrySlug={country.slug} countryName={country.name} />
          <RecentlyExplored countrySlug={country.slug} countryName={country.name} />

          <div className="split" style={{ marginTop: "2.6rem", alignItems: "start" }}>
            <div className="prose">
              <p className="eyebrow">Overview</p>
              <h2 style={{ fontSize: "1.9rem" }}>About {country.name}</h2>
              <p>{country.description || `${country.name} is recorded in the World Explorer directory under ${country.continent}.`}</p>

              <h2 style={{ fontSize: "1.5rem" }}>Languages</h2>
              {country.languages.length ? (
                <ul className="chip-row" style={{ listStyle: "none", padding: 0 }}>
                  {country.languages.map((l) => <li key={l} className="chip">{l}</li>)}
                </ul>
              ) : <p>No languages recorded for this entry in the source dataset.</p>}

              <h2 style={{ fontSize: "1.5rem" }}>Currency</h2>
              {country.currencies.length ? (
                <ul style={{ paddingLeft: "1.2rem", color: "var(--ink-2)" }}>
                  {country.currencies.map((c) => (
                    <li key={c.code || c.name}>{c.name}{c.symbol ? ` (${c.symbol})` : ""}{c.code ? ` — ${c.code}` : ""}</li>
                  ))}
                </ul>
              ) : <p>No currency recorded for this entry.</p>}

              <h2 style={{ fontSize: "1.5rem" }}>Travel information</h2>
              <p>
                Entry requirements, visas and safety conditions change frequently and are never summarised from
                memory here. Before travelling to {country.name}, check the official immigration and foreign-affairs
                sources of {country.name} and your own government, and the official resources listed below.
              </p>
              <p>
                <Link href="/history" className="btn btn--ghost btn--sm">History &amp; heritage coverage <ArrowRight size={15} aria-hidden="true" /></Link>{" "}
                <Link href="/travel-guide" className="btn btn--ghost btn--sm">Travel guide <ArrowRight size={15} aria-hidden="true" /></Link>
              </p>
            </div>

            <div id="country-map">
              <h2 style={{ fontSize: "1.5rem" }}><span className="eyebrow" style={{ display: "block", marginBottom: "0.4rem" }}>Location</span>Where is {country.name}?</h2>
              {country.lat !== null ? (
                <MapSection points={[{ slug: country.slug, name: country.name, capital: country.capital, continent: country.continent, lat: country.lat, lng: country.lng }]} height={380} />
              ) : (
                <div className="empty-state"><p>No coordinates are recorded for this entry.</p></div>
              )}
              <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: "0.8rem" }}>
                Marker position: {country.lat !== null ? `${country.lat.toFixed(2)}°, ${country.lng.toFixed(2)}°` : "—"} (source dataset).
                This map shows position only; it does not draw political boundaries.
              </p>
            </div>
          </div>
        </div>
      </section>

      {wildlifeGallery.length ? (
        <section className="section" aria-label={`${country.name} wildlife images`}>
          <div className="container">
            <SectionHead
              eyebrow="Wildlife"
              title={`${country.name} wildlife images`}
              lead={`Wildlife photography placed on this page from the media library. Browse all of it in the Global Gallery.`}
              actionHref={`/gallery?country=${country.slug}&category=wildlife`}
              actionLabel="Wildlife gallery"
            />
            <div className="card-grid">
              {wildlifeGallery.map((m) => (
                <div key={m.slug} className="card">
                  <div className="card__media">
                    <Image src={m.imageUrl} alt={m.altText || m.title} fill sizes="33vw" />
                    <span className="card__badge">Wildlife</span>
                  </div>
                  <div className="card__body">
                    <h3 className="card__title" style={{ fontSize: "1.1rem" }}>{m.title}</h3>
                    <p className="card__desc">{m.altText}</p>
                    <p className="card__desc">
                      <Camera size={14} aria-hidden="true" style={{ verticalAlign: "text-bottom" }} />{" "}
                      {m.photographer ? m.photographer : "Photographer not recorded in media library."}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {gallery.length ? (
        <section className="section section--sand" aria-label={`${country.name} gallery`}>
          <div className="container">
            <SectionHead eyebrow="Photography" title={`${country.name} in the gallery`} actionHref="/gallery" actionLabel="Open gallery" />
            <div className="card-grid">
              {gallery.map((m) => (
                <figure key={m.slug} style={{ margin: 0 }}>
                  <div className="card">
                    <div className="card__media">
                      <Image src={m.imageUrl} alt={m.altText || m.title} fill sizes="33vw" />
                    </div>
                    <figcaption className="card__body">
                      <h3 className="card__title" style={{ fontSize: "1.1rem" }}>{m.title}</h3>
                      <p className="card__desc">
                        <Camera size={14} aria-hidden="true" style={{ verticalAlign: "text-bottom" }} />{" "}
                        {m.photographer ? `${m.photographer}` : "Photographer not recorded in media library."}{" "}
                        {m.sourceUrl ? (
                          <a href={m.sourceUrl} target="_blank" rel="noopener noreferrer">Source <ExternalLink size={12} aria-hidden="true" /></a>
                        ) : null}
                      </p>
                    </figcaption>
                  </div>
                </figure>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {related.length ? (
        <section className="section" aria-label="Related countries">
          <div className="container">
            <SectionHead
              eyebrow={`More in ${country.continent}`}
              title="Related places"
              lead={`Other ${country.continent} records, ordered by recorded population.`}
              actionHref={`/countries?continent=${country.continentSlug}`}
              actionLabel={`All ${country.continent}`}
            />
            <Carousel label={`Related to ${country.name}`}>
              {related.map((c) => <CountryCard key={c.slug} country={c} />)}
            </Carousel>
          </div>
        </section>
      ) : null}
    </>
  );
}
