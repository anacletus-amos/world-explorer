import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { COUNTRY_SECTIONS } from "@/lib/country-sections.js";

/** Cross-links from the overview page into every country section. */
export default function CountrySectionLinks({ countrySlug, countryName }) {
  return (
    <nav className="section-links" aria-label="Explore this country">
      <p className="eyebrow">Explore {countryName || countrySlug.replace(/-/g, " ")} in depth</p>
      <div className="section-links__grid">
        {COUNTRY_SECTIONS.map((s) => (
          <Link key={s.slug} href={`/countries/${countrySlug}/${s.slug}`} className="section-links__item">
            <span>
              <strong>{s.label}</strong>
              <small>{s.title}</small>
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </nav>
  );
}
