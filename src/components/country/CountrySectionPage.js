import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight, Camera, ExternalLink, MapPin } from "lucide-react";
import MapSection from "@/components/map/MapSection.js";
import GalleryGrid from "@/components/gallery/GalleryGrid.js";
import Pagination from "@/components/ui/Pagination.js";
import OfficialResources from "@/components/sections/OfficialResources.js";
import { SectionHead } from "@/components/cards/Cards.js";
import { CountryFactCard, CountryMediaCard, SectionFacts } from "@/components/country/CountryFacts.js";
import { getCountryCached } from "@/lib/country-data.js";
import {
  listCountrySections, listPlaces, listCountrySectionMedia, listGalleryMedia,
  listRelatedCountries, listCountryStories, listTourismResources,
} from "@/lib/db/queries.js";
import { COUNTRY_SECTIONS, countrySection, countrySectionHeroLead, countrySectionHeroTitle, placeHref, placeTypeLabel } from "@/lib/country-sections.js";
import PageHero from "@/components/hero/PageHero.js";
import { MEDIA_CATEGORIES, countryHeroImage, heroCaption } from "@/lib/images.js";
import { slugify } from "@/lib/format.js";
import { breadcrumbJsonLd } from "@/lib/seo.js";

function paragraphs(text) {
  return String(text || "").split(/\n\s*\n/).filter(Boolean);
}

function host(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

function PlaceCard({ countrySlug, type, place }) {
  return (
    <Link href={placeHref(countrySlug, type, place.slug)} className="place-card">
      <span className="place-card__icon" aria-hidden="true"><MapPin size={20} /></span>
      <span className="place-card__body">
        <span className="card__meta">{placeTypeLabel(type)}{place.isFeatured ? " · Featured" : ""}{place.isCapital ? " · Capital" : ""}</span>
        <strong>{place.name}</strong>
        <span className="place-card__summary">{place.summary || place.description || "Open this place for details recorded in the directory."}</span>
        <span className="place-card__cta">Open place <ArrowRight size={15} aria-hidden="true" /></span>
      </span>
    </Link>
  );
}

function MediaGrid({ items }) {
  if (!items.length) return null;
  return <div className="media-grid">{items.map((m) => <CountryMediaCard key={m.slug} item={m} />)}</div>;
}

/**
 * Shared implementation for every country subpage.
 * The page is fully country-specific: country facts, its own media placements,
 * its own places, map, tourism links and related countries. Editorial entries
 * come from the database and are never generated to fill space.
 */
export default async function CountrySectionPage({ countrySlug, section: sectionSlug, searchParams = {} }) {
  const country = await getCountryCached(countrySlug);
  if (!country) notFound();
  const section = countrySection(sectionSlug);
  if (!section) notFound();

  const isGallery = sectionSlug === "gallery";
  const page = Math.max(1, Number.parseInt(searchParams.page || "1", 10) || 1);
  const category = String(searchParams.category || "");
  const q = String(searchParams.q || "");

  const query = (label, fn) => fn().catch((err) => {
    console.error(`[country-section] ${label} failed for ${countrySlug}/${sectionSlug}:`, err?.message || err);
    throw err;
  });
  const [sections, placesResult, related, stories, tourism, gallery, media] = await Promise.all([
    query("sections", () => listCountrySections(countrySlug, { section: sectionSlug })),
    section.placeType
      ? query("places", () => listPlaces({ countrySlug, type: section.placeType, limit: 60 }))
      : Promise.resolve({ data: [] }),
    query("related", () => listRelatedCountries(country, 6)),
    query("stories", () => listCountryStories(countrySlug, 4)),
    query("tourism", () => listTourismResources({ countrySlug })),
    isGallery
      ? query("gallery", () => listGalleryMedia({ countrySlug, category, q, page, limit: 24 }))
      : Promise.resolve(null),
    !isGallery && sectionSlug !== "travel-guide"
      ? query("media", () => listCountrySectionMedia(countrySlug, {
        placement: `country_${sectionSlug}`,
        fallbackCategories: section.mediaCategories,
        limit: 8,
      }))
      : Promise.resolve([]),
  ]);

  const places = placesResult.data || [];
  const capital = country.capital
    ? { slug: slugify(country.capital), name: country.capital, summary: `Capital city of ${country.name}, recorded in the country dataset.`, isCapital: true, isFeatured: false }
    : null;
  const visiblePlaces = sectionSlug === "cities" && capital ? places.filter((p) => p.slug !== capital.slug) : places;
  const mapPoints = [
    ...(country.lat !== null ? [{ slug: country.slug, name: country.name, capital: country.capital, continent: country.continent, lat: country.lat, lng: country.lng, href: `/countries/${country.slug}` }] : []),
    ...places.filter((p) => p.lat !== null && p.lng !== null).map((p) => ({
      slug: p.slug, name: p.name, capital: country.name, continent: country.continent, lat: p.lat, lng: p.lng,
      href: placeHref(country.slug, p.type, p.slug),
    })),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd([
            { name: "Home", href: "/" },
            { name: "Countries", href: "/countries" },
            { name: country.name, href: `/countries/${country.slug}` },
            { name: section.label },
          ])),
        }}
      />
      {(() => {
        // Section hero photo: first image placed in this section, else this
        // country's assigned hero photo, else the identity gradient + flag.
        const sectionPhoto = media[0] || gallery?.data?.[0] || null;
        const fallbackPhoto = countryHeroImage(country);
        const hero = sectionPhoto
          ? { imageUrl: sectionPhoto.imageUrl, imageAlt: sectionPhoto.altText || sectionPhoto.title, caption: heroCaption(sectionPhoto) }
          : fallbackPhoto
            ? { imageUrl: fallbackPhoto.imageUrl, imageAlt: fallbackPhoto.altText, caption: heroCaption(fallbackPhoto) }
            : { imageUrl: null, imageAlt: "", caption: null };
        const slideSource = media.length ? media : (gallery?.data || []);
        const heroSlides = slideSource.slice(0, 4).map((m) => ({
          imageUrl: m.imageUrl, imageAlt: m.altText || m.title, caption: heroCaption(m),
        }));
        if (fallbackPhoto && !heroSlides.some((s) => s.imageUrl === fallbackPhoto.imageUrl)) {
          heroSlides.push({ imageUrl: fallbackPhoto.imageUrl, imageAlt: fallbackPhoto.altText, caption: heroCaption(fallbackPhoto) });
        }
        return (
          <PageHero
            eyebrow={`${country.name} · ${country.continent}`}
            title={countrySectionHeroTitle(sectionSlug, country.name)}
            lead={countrySectionHeroLead(country, sectionSlug)}
            imageUrl={hero.imageUrl}
            imageAlt={hero.imageAlt}
            caption={hero.caption}
            slides={heroSlides.length > 1 ? heroSlides.slice(0, 4) : []}
            flagUrl={country.flagPng}
            compact
          >
            <nav className="breadcrumbs breadcrumbs--on-hero" aria-label="Breadcrumb">
              <Link href="/">Home</Link><span aria-hidden="true">/</span>
              <Link href="/countries">Countries</Link><span aria-hidden="true">/</span>
              <Link href={`/countries/${country.slug}`}>{country.name}</Link><span aria-hidden="true">/</span>
              <span aria-current="page">{section.label}</span>
            </nav>
          </PageHero>
        );
      })()}

      <section className="section section--tight">
        <div className="container country-layout">
          <div className="country-main">
            <SectionFacts country={country} sectionSlug={sectionSlug} />

            {sections.length ? (
              <div className="country-editorial">
                {sections.map((entry) => (
                  <article key={entry.id} className="country-editorial__entry">
                    <h2>{entry.title}</h2>
                    {paragraphs(entry.body).map((p, i) => <p key={i}>{p}</p>)}
                  </article>
                ))}
              </div>
            ) : null}

            {section.placeType ? (
              <div className="country-block">
                <SectionHead
                  eyebrow={placeTypeLabel(section.placeType) + "s"}
                  title={`${country.name} ${placeTypeLabel(section.placeType).toLowerCase()} directory`}
                  lead={places.length || capital
                    ? "Entries recorded in the World Explorer database for this country. Open any card for its own detail page."
                    : "No entries have been recorded yet. Administrators can add sourced entries from the dashboard."}
                />
                {places.length || capital ? (
                  <div className="place-grid">
                    {sectionSlug === "cities" && capital ? <PlaceCard countrySlug={country.slug} type="city" place={capital} /> : null}
                    {visiblePlaces.map((p) => <PlaceCard key={p.id} countrySlug={country.slug} type={p.type} place={p} />)}
                  </div>
                ) : (
                  <div className="empty-state">
                    <h3>No {placeTypeLabel(section.placeType).toLowerCase()} records for {country.name} yet</h3>
                    <p>We publish only sourced entries. Nothing is invented to fill this directory.</p>
                  </div>
                )}
              </div>
            ) : null}

            {isGallery ? (
              <div className="country-block">
                <form className="filter-bar" method="get" action={`/countries/${country.slug}/gallery`} role="search" aria-label={`Filter ${country.name} gallery`}>
                  <div className="field">
                    <label htmlFor="country-gallery-category">Category</label>
                    <select className="select" id="country-gallery-category" name="category" defaultValue={category}>
                      <option value="">All categories</option>
                      {MEDIA_CATEGORIES.filter((c) => c !== "flag").map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="country-gallery-q">Search images</label>
                    <input className="input" id="country-gallery-q" name="q" type="search" defaultValue={q} placeholder="Title or description…" />
                  </div>
                  <button className="btn btn--accent" type="submit">Filter gallery</button>
                  {category || q ? <Link className="btn btn--ghost" href={`/countries/${country.slug}/gallery`}>Clear</Link> : null}
                </form>
                <p className="results-meta" aria-live="polite"><strong>{gallery.meta.total}</strong> photograph{gallery.meta.total === 1 ? "" : "s"} assigned to {country.name} · Page {gallery.meta.page} of {gallery.meta.totalPages}</p>
                {gallery.data.length ? (
                  <>
                    <GalleryGrid items={gallery.data} />
                    <Pagination basePath={`/countries/${country.slug}/gallery`} params={{ category, q }} page={gallery.meta.page} totalPages={gallery.meta.totalPages} />
                  </>
                ) : (
                  <div className="empty-state">
                    <h3>No photographs match</h3>
                    <p>Only images assigned to {country.name} appear here. Administrators can assign media to this country from the dashboard.</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="country-block">
                <SectionHead
                  eyebrow="Photography"
                  title={`${country.name} in pictures`}
                  lead="Images placed in this section of the media library. Attribution is shown exactly as recorded."
                />
                {media.length ? (
                  <MediaGrid items={media} />
                ) : (
                  <div className="empty-state">
                    <h3>No photographs placed in this section yet</h3>
                    <p>Browse the <Link href={`/countries/${country.slug}/gallery`}>country gallery</Link> or the <Link href="/gallery">Global Gallery</Link> for images assigned to {country.name}.</p>
                  </div>
                )}
              </div>
            )}

            {sectionSlug === "travel-guide" ? (
              <div className="country-block prose">
                <h2>Before you travel to {country.name}</h2>
                <p>
                  Entry requirements, visas, safety and health conditions change frequently and are never summarised from memory here.
                  Check {country.name}&apos;s official immigration sources, your own government&apos;s travel advice, and the verified tourism
                  resources on this page before booking.
                </p>
                <ul className="checklist">
                  <li><strong>Documents:</strong> passport validity, visa or entry permission, return or onward travel evidence.</li>
                  <li><strong>Safety &amp; health:</strong> current government advice, vaccinations, insurance, and local emergency numbers.</li>
                  <li><strong>Money:</strong> {country.currencies.length ? country.currencies.map((c) => `${c.name}${c.code ? ` (${c.code})` : ""}`).join(", ") : "the local currency is not recorded in our dataset"}.</li>
                  <li><strong>Language:</strong> {country.languages.length ? country.languages.join(", ") : "not recorded in our dataset"}.</li>
                  <li><strong>Respect:</strong> local customs vary by community and region; ask locally and travel as a guest.</li>
                </ul>
                <h2>Official tourism resources</h2>
                {tourism.length ? (
                  <ul className="resource-list">
                    {tourism.map((r) => (
                      <li key={r.id}>
                        <a href={r.url} target="_blank" rel="noopener noreferrer">
                          <span><strong>{r.name}</strong><small>{host(r.url)} · verified {r.lastVerifiedAt || "recently"}</small></span>
                          <ExternalLink size={15} aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Official tourism website not yet verified for {country.name}. We do not guess official links.</p>
                )}
                <h2>Global reference organisations</h2>
                <OfficialResources />
              </div>
            ) : null}

            {stories.length ? (
              <div className="country-block">
                <SectionHead eyebrow="Related stories" title={`Reading on ${country.name}`} />
                <ul className="story-list">
                  {stories.map((s) => (
                    <li key={s.slug}>
                      <Link href={`/stories/${s.slug}`}>
                        {s.heroImage ? <Image src={s.heroImage} alt="" width={120} height={80} /> : null}
                        <span><strong>{s.title}</strong><small>{s.excerpt}</small></span>
                        <ArrowRight size={16} aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="country-block">
              <SectionHead eyebrow="Continue" title="Other sections for this country" />
              <div className="chip-row">
                <Link className="chip" href={`/countries/${country.slug}`}>Overview</Link>
                {COUNTRY_SECTIONS.filter((s) => s.slug !== sectionSlug).map((s) => (
                  <Link key={s.slug} className="chip" href={`/countries/${country.slug}/${s.slug}`}>{s.label}</Link>
                ))}
              </div>
            </div>
          </div>

          <div className="country-aside">
            <CountryFactCard country={country} />
            {mapPoints.length ? (
              <div className="country-aside__map">
                <h2 className="country-aside__title">Location</h2>
                <MapSection points={mapPoints} height={300} />
                <p className="country-aside__meta">Marker positions use the coordinates recorded in the country dataset. The basemap draws official boundaries; World Explorer makes no boundary claims of its own.</p>
              </div>
            ) : null}
            <div className="country-aside__card">
              <h2 className="country-aside__title">Official tourism resources</h2>
              {tourism.length ? (
                <ul className="country-aside__links">
                  {tourism.map((r) => (
                    <li key={r.id}>
                      <a href={r.url} target="_blank" rel="noopener noreferrer">{r.name} <ExternalLink size={13} aria-hidden="true" /></a>
                      <small>{host(r.url)}</small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Official tourism website not yet verified for {country.name}.</p>
              )}
            </div>
            {related.length ? (
              <div className="country-aside__card">
                <h2 className="country-aside__title">More in {country.continent}</h2>
                <ul className="country-aside__links">
                  {related.map((c) => (
                    <li key={c.slug}><Link href={`/countries/${c.slug}`}>{c.name} <ArrowRight size={13} aria-hidden="true" /></Link><small>{c.capital || "Capital not recorded"}</small></li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p className="country-aside__meta"><Camera size={14} aria-hidden="true" /> Photographer, licence and source fields are displayed only when recorded in the media library.</p>
          </div>
        </div>
      </section>
    </>
  );
}
