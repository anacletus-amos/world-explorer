import Link from "next/link";
import HeroSlideshow from "@/components/hero/HeroSlideshow.js";
import Pagination from "@/components/ui/Pagination.js";
import { CountryCard, SectionHead } from "@/components/cards/Cards.js";
import { listCountries } from "@/lib/db/queries.js";
import { HEROES } from "@/lib/images.js";
import { CONTINENTS } from "@/lib/continents.js";
import { parsePagination } from "@/lib/format.js";

export const metadata = {
  title: "Destinations",
  description: "Destination inspiration from the World Explorer directory — browse places by continent and population.",
};

export const dynamic = "force-dynamic";

export default async function DestinationsPage({ searchParams }) {
  const sp = await searchParams;
  const continent = sp.continent || "";
  const { page, limit } = parsePagination(new URLSearchParams(sp), { defaultLimit: 12 });

  let result = { data: [], meta: { page, limit, total: 0, totalPages: 1 } };
  try {
    result = await listCountries({ continent, page, limit, sort: "population_desc" });
  } catch { /* empty state below */ }

  return (
    <>
      <HeroSlideshow
        slides={HEROES.travel}
        eyebrow="Destinations"
        title="Where to next? Everywhere, eventually."
        lead="Destination ideas drawn from the full directory — filter by continent and browse by recorded population, or open the map and pick a direction."
        primaryCta={{ href: "/explore#world-map", label: "Open the world map" }}
        secondaryCta={{ href: "/travel-guide", label: "Travel guide" }}
        compact
      />

      <section className="section">
        <div className="container">
          <SectionHead
            eyebrow="Destinations"
            title="Places worth your time"
            lead="Ordered by recorded population — the largest human geographies first. Use the continent filter to narrow the world down to one region at a time."
          />

          <form className="filter-bar" method="get" action="/destinations" role="search" aria-label="Filter destinations">
            <div className="field">
              <label htmlFor="dest-continent">Continent</label>
              <select className="select" id="dest-continent" name="continent" defaultValue={continent}>
                <option value="">All continents</option>
                {CONTINENTS.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </select>
            </div>
            <button className="btn btn--accent" type="submit">Filter destinations</button>
            {continent ? <Link className="btn btn--ghost" href="/destinations">Clear</Link> : null}
          </form>

          <p className="results-meta" aria-live="polite">
            <strong>{result.meta.total}</strong> destination records · Page {result.meta.page} of {result.meta.totalPages}
          </p>

          {result.data.length ? (
            <>
              <div className="card-grid">
                {result.data.map((c) => <CountryCard key={c.slug} country={c} />)}
              </div>
              <Pagination basePath="/destinations" params={{ continent }} page={result.meta.page} totalPages={result.meta.totalPages} />
            </>
          ) : (
            <div className="empty-state">
              <h3>No destinations loaded</h3>
              <p>Run <code>npm run seed</code> to load the country directory, then refresh.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
