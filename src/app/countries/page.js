import HeroSlideshow from "@/components/hero/HeroSlideshow.js";
import Pagination from "@/components/ui/Pagination.js";
import { CountryCard } from "@/components/cards/Cards.js";
import { listCountries } from "@/lib/db/queries.js";
import { HEROES } from "@/lib/images.js";
import { CONTINENTS } from "@/lib/continents.js";
import { parsePagination, formatNumber } from "@/lib/format.js";

export const metadata = {
  title: "Countries & Territories",
  description: "Browse every country and territory in the World Explorer directory — search by name or capital, filter by continent.",
};

export const dynamic = "force-dynamic";

const SORT_OPTIONS = [
  { value: "name", label: "Name (A–Z)" },
  { value: "population", label: "Population (highest first)" },
  { value: "area", label: "Area (largest first)" },
];

export default async function CountriesPage({ searchParams }) {
  const sp = await searchParams;
  const q = sp.q || "";
  const continent = sp.continent || "";
  const tag = sp.tag || "";
  const sortParam = sp.sort === "population" ? "population_desc" : sp.sort === "area" ? "area_desc" : "name";
  const { page, limit } = parsePagination(new URLSearchParams(sp), { defaultLimit: 24 });

  let result = { data: [], meta: { page, limit, total: 0, totalPages: 1 } };
  try {
    result = await listCountries({ q, continent, tag, page, limit, sort: sortParam });
  } catch {
    result = { data: [], meta: { page, limit, total: 0, totalPages: 1 } };
  }

  return (
    <>
      <HeroSlideshow
        slides={HEROES.countries}
        eyebrow="Countries"
        title="Every country, territory and dependence — one directory."
        lead="Sovereign states and territories are clearly distinguished. Facts on each page come from the sourced dataset recorded in our database."
        primaryCta={{ href: "/search", label: "Search the directory" }}
        compact
      />

      <section className="section">
        <div className="container">
          <form className="filter-bar" method="get" action="/countries" role="search" aria-label="Filter countries">
            <div className="field">
              <label htmlFor="filter-q">Search name or capital</label>
              <input className="input" id="filter-q" name="q" type="search" defaultValue={q} placeholder="e.g. Switzerland, Bern…" />
            </div>
            <div className="field">
              <label htmlFor="filter-continent">Continent</label>
              <select className="select" id="filter-continent" name="continent" defaultValue={continent}>
                <option value="">All continents</option>
                {CONTINENTS.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="filter-sort">Sort by</label>
              <select className="select" id="filter-sort" name="sort" defaultValue={sp.sort || "name"}>
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            {tag ? <input type="hidden" name="tag" value={tag} /> : null}
            <button className="btn btn--accent" type="submit">Apply filters</button>
            {(q || continent || tag) ? <a className="btn btn--ghost" href="/countries">Clear</a> : null}
          </form>

          <p className="results-meta" aria-live="polite">
            Showing <strong>{result.meta.total}</strong> record{result.meta.total === 1 ? "" : "s"}
            {q ? <> matching “<strong>{q}</strong>”</> : null}
            {continent ? <> in <strong>{CONTINENTS.find((c) => c.slug === continent)?.name || continent}</strong></> : null}
            {tag ? <> tagged <strong>{tag}</strong></> : null} · Page {result.meta.page} of {result.meta.totalPages}
          </p>

          {result.data.length ? (
            <>
              <div className="card-grid">
                {result.data.map((c) => <CountryCard key={c.slug} country={c} />)}
              </div>
              <Pagination
                basePath="/countries"
                params={{ q, continent, tag, sort: sp.sort || "name" }}
                page={result.meta.page}
                totalPages={result.meta.totalPages}
              />
            </>
          ) : (
            <div className="empty-state">
              <h3>No countries found</h3>
              <p>
                {result.meta.total === 0 && !q && !continent && !tag
                  ? "The directory appears empty. Run npm run seed to load the country dataset, then refresh this page."
                  : "Try a different search term or clear the continent filter."}
              </p>
              <p style={{ margin: 0 }}><a className="btn btn--accent" href="/countries">Show all countries</a></p>
            </div>
          )}

          <p style={{ color: "var(--muted)", marginTop: "2rem", fontSize: "0.9rem" }}>
            Directory size: {formatNumber(result.meta.total)} matching records. Population figures are the most recent
            the latest recorded values from the source population dataset at seed time where available; “—” means no figure is stored for that record.
          </p>
        </div>
      </section>
    </>
  );
}
