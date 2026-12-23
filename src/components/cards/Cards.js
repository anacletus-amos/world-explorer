import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Globe } from "lucide-react";
import { CONTINENT_IMAGES, countryHeroImage, photoUrl } from "@/lib/images.js";
import { continentName } from "@/lib/continents.js";

export function SectionHead({ eyebrow, title, lead, actionHref, actionLabel }) {
  return (
    <div className="section-head section-head__row">
      <div>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2>{title}</h2>
        {lead ? <p>{lead}</p> : null}
      </div>
      {actionHref ? (
        <Link href={actionHref} className="btn btn--ghost">
          {actionLabel || "View all"} <ArrowRight size={17} aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}

export function CountryCard({ country }) {
  // Only photography assigned to THIS country (database / verified set) may
  // appear on its card. Countries without an assigned photo get a designed
  // identity placeholder — never another country's or continent's photo.
  const hero = countryHeroImage(country);
  return (
    <Link href={`/countries/${country.slug}`} className="card" aria-label={`Explore ${country.name}`}>
      <div className="card__media">
        {hero ? (
          <Image src={hero.imageUrl} alt={hero.altText || hero.title || `${country.name} photograph`} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
        ) : (
          <span className="card__media-placeholder" aria-hidden="true">
            <span className="card__placeholder-monogram">{country.name.trim().charAt(0) || "?"}</span>
            <span className="card__placeholder-note">Signature photography in curation</span>
          </span>
        )}
        <span className="card__badge">{country.independent ? "Sovereign state" : "Territory"}</span>
      </div>
      <div className="card__body">
        <p className="card__meta">{country.continent}{country.capital ? ` · ${country.capital}` : ""}</p>
        <h3 className="card__title">{country.name}</h3>
        <p className="card__desc">{country.description || `${country.name} — explore its geography, culture and travel context.`}</p>
        <span className="card__foot">Explore country <ArrowRight size={17} aria-hidden="true" /></span>
      </div>
    </Link>
  );
}

export function ContentCard({ href, imageUrl: src, imageId, title, description, meta, badge, alt }) {
  const url = src || (imageId ? photoUrl(imageId, 900) : null);
  return (
    <Link href={href} className="card" aria-label={title}>
      <div className="card__media">
        {url ? <Image src={url} alt={alt || title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" /> : null}
        {badge ? <span className="card__badge">{badge}</span> : null}
      </div>
      <div className="card__body">
        {meta ? <p className="card__meta">{meta}</p> : null}
        <h3 className="card__title">{title}</h3>
        <p className="card__desc">{description}</p>
        <span className="card__foot">Read more <ArrowRight size={17} aria-hidden="true" /></span>
      </div>
    </Link>
  );
}

export function ContinentTile({ continent }) {
  const img = CONTINENT_IMAGES[continent.slug];
  return (
    <Link href={`/countries?continent=${continent.slug}`} className="continent-tile">
      {img ? <Image src={photoUrl(img.id, 900)} alt={img.alt} fill sizes="(max-width: 640px) 100vw, 33vw" /> : null}
      <div className="continent-tile__body">
        <h3>{continent.name}</h3>
        <p>{continent.count} record{continent.count === 1 ? "" : "s"} · {continent.sovereignCount} sovereign</p>
      </div>
    </Link>
  );
}

export { continentName };
