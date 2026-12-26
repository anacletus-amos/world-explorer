import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ExternalLink, MapPin } from "lucide-react";
import MapSection from "@/components/map/MapSection.js";
import GalleryGrid from "@/components/gallery/GalleryGrid.js";
import { SectionHead } from "@/components/cards/Cards.js";
import { CountryFactCard, CountryMediaCard } from "@/components/country/CountryFacts.js";
import { getCountryCached } from "@/lib/country-data.js";
import {
  getPlace, listPlaces, listPlaceMedia, listCountrySectionMedia, listGalleryMedia,
  listTourismResources,
} from "@/lib/db/queries.js";
import { placeHref, placeTypeLabel } from "@/lib/country-sections.js";
import PageHero from "@/components/hero/PageHero.js";
import { countryHeroImage, heroCaption } from "@/lib/images.js";
import { slugify } from "@/lib/format.js";
import { breadcrumbJsonLd, placeJsonLd } from "@/lib/seo.js";

function host(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

/**
 * Destination, city and attraction detail page.
 * The capital city always has a detail page even before an administrator
 * records it as a place: it is real data from the country record, clearly
 * labelled as a country-dataset capital rather than invented city content.
 */
export default async function PlaceDetailPage({ countrySlug, type, slug }) {
  const country = await getCountryCached(countrySlug);
  if (!country) notFound();

  let place = await getPlace(countrySlug, type, slug).catch((err) => {
    console.error(`[place] lookup failed for ${countrySlug}/${type}/${slug}:`, err?.message || err);
    throw err;
  });
  if (!place && type === "city" && country.capital && slug === slugify(country.capital)) {
    place = {
      id: null,
      countrySlug,
      type: "city",
      slug,
      name: country.capital,
      summary: `Capital city of ${country.name}, recorded in the country dataset.`,
      description: `The capital of ${country.name} as recorded in the country dataset. Country-level facts shown here (area, population, coordinates) describe the whole country, not the city itself.`,
      lat: country.lat,
      lng: country.lng,
      isCapital: true,
      isFeatured: false,
      isPublished: true,
    };
  }
  if (!place) notFound();

  const query = (label, fn, fallback) => fn().catch((err) => {
    console.error(`[place] ${label} failed for ${countrySlug}/${type}/${slug}:`, err?.message || err);
    throw err;
  });
  const [media, fallbackMedia, gallery, tourism, relatedResult] = await Promise.all([
    place.id ? query("place media", () => listPlaceMedia(countrySlug, place.id, 12)) : Promise.resolve([]),
    query("section media", () => listCountrySectionMedia(countrySlug, { placement: `country_${type === "city" ? "cities" : type === "destination" ? "destinations" : "attractions"}`, limit: 8 })),
    query("gallery", () => listGalleryMedia({ countrySlug, limit: 6 })),
    query("tourism", () => listTourismResources({ countrySlug })),
    query("related", () => listPlaces({ countrySlug, type, limit: 8 })),
  ]);
  const related = (relatedResult.data || []).filter((p) => p.slug !== place.slug).slice(0, 6);
  const images = media.length ? media : fallbackMedia;

  const sectionSlug = type === "city" ? "cities" : type === "destination" ? "destinations" : "attractions";
  const sectionLabel = type === "city" ? "Cities" : type === "destination" ? "Destinations" : "Attractions";
  const mapPoints = [];
  if (place.lat !== null && place.lng !== null) {
    mapPoints.push({ slug: place.slug, name: place.name, capital: country.name, continent: country.continent, lat: place.lat, lng: place.lng, href: placeHref(country.slug, type, place.slug) });
  } else if (country.lat !== null) {
    mapPoints.push({ slug: country.slug, name: country.name, capital: country.capital, continent: country.continent, lat: country.lat, lng: country.lng, href: `/countries/${country.slug}` });
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd([
            { name: "Home", href: "/" },
            { name: "Countries", href: "/countries" },
            { name: country.name, href: `/countries/${country.slug}` },
            { name: sectionLabel, href: `/countries/${country.slug}/${sectionSlug}` },
            { name: place.name },
          ])),
        }}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(placeJsonLd({ place, country, type })) }} />
      {(() => {
        const placePhoto = images[0] || null;
        const fallbackPhoto = countryHeroImage(country);
        const hero = placePhoto
          ? { imageUrl: placePhoto.imageUrl, imageAlt: placePhoto.altText || placePhoto.title, caption: heroCaption(placePhoto) }
          : fallbackPhoto
            ? { imageUrl: fallbackPhoto.imageUrl, imageAlt: fallbackPhoto.altText, caption: heroCaption(fallbackPhoto) }
            : { imageUrl: null, imageAlt: "", caption: null };
        const verb = type === "attraction" ? "Explore" : "Discover";
        const heroSlides = images.slice(0, 4).map((m) => ({
          imageUrl: m.imageUrl, imageAlt: m.altText || m.title, caption: heroCaption(m),
        }));
        if (fallbackPhoto && !heroSlides.some((s) => s.imageUrl === fallbackPhoto.imageUrl) && heroSlides.length < 4) {
          heroSlides.push({ imageUrl: fallbackPhoto.imageUrl, imageAlt: fallbackPhoto.altText, caption: heroCaption(fallbackPhoto) });
        }
        return (
          <PageHero
            eyebrow={`${country.name} · ${placeTypeLabel(type)}${place.isCapital ? " · Capital" : ""}`}
            title={`${verb} ${place.name}`}
            lead={place.summary || `A ${placeTypeLabel(type).toLowerCase()} recorded in ${country.name}.`}
            imageUrl={hero.imageUrl}
            imageAlt={hero.imageAlt}
            caption={hero.caption}
            slides={heroSlides.length > 1 ? heroSlides : []}
            flagUrl={country.flagPng}
            primaryCta={{ href: `/countries/${country.slug}/${sectionSlug}`, label: `All ${sectionLabel.toLowerCase()}` }}
            secondaryCta={{ href: `/countries/${country.slug}`, label: `${country.name} overview` }}
            compact
          >
            <nav className="breadcrumbs breadcrumbs--on-hero" aria-label="Breadcrumb">
              <Link href="/">Home</Link><span aria-hidden="true">/</span>
              <Link href="/countries">Countries</Link><span aria-hidden="true">/</span>
              <Link href={`/countries/${country.slug}`}>{country.name}</Link><span aria-hidden="true">/</span>
              <Link href={`/countries/${country.slug}/${sectionSlug}`}>{sectionLabel}</Link><span aria-hidden="true">/</span>
              <span aria-current="page">{place.name}</span>
            </nav>
          </PageHero>
        );
      })()}

      <section className="section section--tight">
        <div className="container country-layout">
          <div className="country-main">
            <div className="prose">
              <h2>About {place.name}</h2>
              {String(place.description || place.summary || "").split(/\n\s*\n/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
              {!place.id ? (
                <p>
                  This page is generated from the recorded capital of {country.name}. More city-level facts are added only when
                  an administrator records a sourced city entry.
                </p>
              ) : null}
            </div>

            {images.length ? (
              <div className="country-block">
                <SectionHead eyebrow="Photography" title={`${place.name} in pictures`} lead="Images placed on this record in the media library." />
                <div className="media-grid">{images.map((m) => <CountryMediaCard key={m.slug} item={m} />)}</div>
              </div>
            ) : (
              <div className="country-block empty-state">
                <h3>No photographs placed on this record yet</h3>
                <p>Images can be assigned to this place from the World Explorer dashboard. Nothing is borrowed from an unrelated country.</p>
              </div>
            )}

            {gallery.data.length ? (
              <div className="country-block">
                <SectionHead eyebrow="Country gallery" title={`More photography from ${country.name}`} actionHref={`/countries/${country.slug}/gallery`} actionLabel="Open country gallery" />
                <GalleryGrid items={gallery.data} />
              </div>
            ) : null}

            {related.length ? (
              <div className="country-block">
                <SectionHead eyebrow="Nearby / related" title={`More ${sectionLabel.toLowerCase()} in ${country.name}`} />
                <div className="place-grid">
                  {related.map((p) => (
                    <Link key={p.id} href={placeHref(country.slug, p.type, p.slug)} className="place-card">
                      <span className="place-card__icon" aria-hidden="true"><MapPin size={20} /></span>
                      <span className="place-card__body">
                        <span className="card__meta">{placeTypeLabel(p.type)}</span>
                        <strong>{p.name}</strong>
                        <span className="place-card__summary">{p.summary || "Open this place for details."}</span>
                        <span className="place-card__cta">Open place <ArrowRight size={15} aria-hidden="true" /></span>
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="country-aside">
            <CountryFactCard country={country} />
            {mapPoints.length ? (
              <div className="country-aside__map">
                <h2 className="country-aside__title">Location</h2>
                <MapSection points={mapPoints} height={300} />
                <p className="country-aside__meta">
                  {place.lat !== null ? `Coordinates recorded for this place: ${Number(place.lat).toFixed(2)}°, ${Number(place.lng).toFixed(2)}°.` : "This record has no coordinates; the map shows the country position from the country dataset."}
                </p>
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
              ) : <p>Official tourism website not yet verified for {country.name}.</p>}
            </div>
            <p className="country-aside__meta">World Explorer is independent and is not affiliated with any tourism board listed here.</p>
          </div>
        </div>
      </section>
    </>
  );
}
