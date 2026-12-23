import Image from "next/image";
import Link from "next/link";
import { ExternalLink, Globe2, Languages, Wallet } from "lucide-react";
import { formatArea, formatNumber } from "@/lib/format.js";

export function Fact({ term, children }) {
  return (
    <div className="fact">
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Compact, reusable country fact panel (all values come from stored records). */
export function CountryFactCard({ country }) {
  return (
    <aside className="country-aside__card" aria-label={`${country.name} key facts`}>
      <div className="country-aside__flag">
        {country.flagPng ? (
          <Image src={country.flagPng} alt={`Flag of ${country.name}`} width={96} height={64} className="country-flag" />
        ) : (
          <span className="country-flag country-flag--fallback" aria-hidden="true"><Globe2 size={26} /></span>
        )}
        <div>
          <p className="eyebrow">Country profile</p>
          <h2>{country.name}</h2>
          <p>{country.continent}{country.subregion ? ` · ${country.subregion}` : ""}</p>
        </div>
      </div>
      <dl className="country-aside__facts">
        <div><dt>Capital</dt><dd>{country.capital || "Not recorded"}</dd></div>
        <div><dt>Population</dt><dd>{country.population !== null ? formatNumber(country.population) : "Not recorded"}</dd></div>
        <div><dt>Area</dt><dd>{formatArea(country.areaKm2)}</dd></div>
        <div><dt>Position</dt><dd>{country.lat !== null ? `${country.lat.toFixed(2)}°, ${country.lng.toFixed(2)}°` : "Not recorded"}</dd></div>
      </dl>
      <p className="country-aside__meta">
        {country.independent ? "Sovereign state" : "Territory / dependency"}{country.unMember ? " · UN member" : ""}
        {country.landlocked ? " · Landlocked" : ""}
      </p>
      <div className="country-aside__chips">
        {country.languages.length ? (
          <p className="chip-row"><Languages size={15} aria-hidden="true" />{country.languages.slice(0, 4).map((l) => <span key={l} className="chip">{l}</span>)}</p>
        ) : null}
        {country.currencies.length ? (
          <p className="chip-row"><Wallet size={15} aria-hidden="true" />{country.currencies.slice(0, 3).map((c) => <span key={c.code || c.name} className="chip">{c.name}{c.code ? ` (${c.code})` : ""}</span>)}</p>
        ) : null}
      </div>
      {country.borders.length ? (
        <p className="country-aside__meta">Land borders recorded with {country.borders.length} countr{country.borders.length === 1 ? "y" : "ies"} (ISO codes): {country.borders.join(", ")}.</p>
      ) : (
        <p className="country-aside__meta">No land borders recorded in the source dataset.</p>
      )}
      <Link className="btn btn--ghost btn--sm" href={`/countries/${country.slug}`}>Open full overview</Link>
    </aside>
  );
}

/** Section-specific factual content. Nothing is generated when no fact is recorded. */
export function SectionFacts({ country, sectionSlug }) {
  const facts = [];
  if (sectionSlug === "culture") {
    facts.push(<Fact key="languages" term="Languages recorded">{country.languages.length ? country.languages.join(", ") : "No languages recorded for this entry."}</Fact>);
  }
  if (["nature", "wildlife", "destinations", "attractions"].includes(sectionSlug)) {
    facts.push(<Fact key="area" term="Recorded area">{formatArea(country.areaKm2)}</Fact>);
    facts.push(<Fact key="terrain" term="Position">{country.lat !== null ? `${country.lat.toFixed(2)}°, ${country.lng.toFixed(2)}°` : "Not recorded"}<small>Source-dataset coordinates</small></Fact>);
    facts.push(<Fact key="landlocked" term="Landlocked">{country.landlocked ? "Yes" : "No"}{country.borders.length ? <small>{country.borders.length} recorded land borders</small> : <small>No land borders recorded</small>}</Fact>);
  }
  if (sectionSlug === "cities") {
    facts.push(<Fact key="capital" term="Capital">{country.capital || "Not recorded"}</Fact>);
  }
  if (sectionSlug === "travel-guide") {
    facts.push(<Fact key="currency" term="Currency">{country.currencies.length ? country.currencies.map((c) => `${c.name}${c.code ? ` (${c.code})` : ""}`).join(", ") : "Not recorded"}</Fact>);
    facts.push(<Fact key="languages" term="Languages recorded">{country.languages.length ? country.languages.join(", ") : "Not recorded"}</Fact>);
    facts.push(<Fact key="capital" term="Capital">{country.capital || "Not recorded"}</Fact>);
  }
  if (!facts.length) return null;
  return <dl className="fact-grid">{facts}</dl>;
}

/** Media card used across country sections. Attribution is never invented. */
export function CountryMediaCard({ item }) {
  return (
    <figure className="media-card">
      <div className="media-card__media">
        <Image src={item.imageUrl} alt={item.altText || item.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
      </div>
      <figcaption className="media-card__body">
        <span className="pill pill--draft">{item.category}</span>
        <h3>{item.title}</h3>
        {item.altText ? <p>{item.altText}</p> : null}
        <p className="media-card__credit">
          {item.photographer || "Photographer not recorded in the media library."}
          {item.sourceUrl ? (
            <> · <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">Source <ExternalLink size={12} aria-hidden="true" /></a></>
          ) : null}
        </p>
      </figcaption>
    </figure>
  );
}
