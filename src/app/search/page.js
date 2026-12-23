import HeroSlideshow from "@/components/hero/HeroSlideshow.js";
import SearchBar from "@/components/search/SearchBar.js";
import { ContentCard, CountryCard, SectionHead } from "@/components/cards/Cards.js";
import { searchAll } from "@/lib/db/queries.js";
import { HEROES } from "@/lib/images.js";

export const metadata = {
  title: "Search",
  description: "Search World Explorer countries, capitals, stories and photography.",
};

export default async function SearchPage({ searchParams }) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();

  let results = null;
  if (q) {
    try {
      results = await searchAll(q, { countryLimit: 24 });
    } catch {
      results = { countries: [], stories: [], media: [] };
    }
  }

  const total = results ? results.countries.length + results.stories.length + results.media.length : 0;

  return (
    <>
      <HeroSlideshow
        slides={HEROES.home.slice(0, 2)}
        eyebrow="Search World Explorer"
        title="Find Your Next Discovery"
        lead="Search countries, destinations, attractions, cultures, stories, and photographs across World Explorer."
        typingPhrases={[
          "Search countries and capitals.",
          "Find destinations and attractions.",
          "Discover stories and photographs.",
        ]}
        compact
      />

      <section className="section">
        <div className="container">
          <div className="search-panel" style={{ marginBottom: "2.2rem" }}>
            <SearchBar defaultValue={q} placeholder="Try “Switzerland”, “Bern”, “heritage”…" autoFocus />
          </div>

          {!q ? (
            <div className="empty-state">
              <h3>What are you looking for?</h3>
              <p>Type a country, capital or keyword above. You can also browse by continent from the <a href="/explore">Explore page</a>.</p>
            </div>
          ) : results && total > 0 ? (
            <>
              <p className="results-meta" aria-live="polite">
                <strong>{total}</strong> result{total === 1 ? "" : "s"} for “<strong>{q}</strong>”
              </p>

              {results.countries.length ? (
                <div style={{ marginBottom: "2.6rem" }}>
                  <SectionHead eyebrow="Countries" title="Countries & territories" actionHref={`/countries?q=${encodeURIComponent(q)}`} actionLabel="All matching countries" />
                  <div className="card-grid">
                    {results.countries.map((c) => <CountryCard key={c.slug} country={c} />)}
                  </div>
                </div>
              ) : null}

              {results.stories.length ? (
                <div style={{ marginBottom: "2.6rem" }}>
                  <SectionHead eyebrow="Stories" title="Stories & learning" actionHref="/stories" actionLabel="All stories" />
                  <div className="card-grid">
                    {results.stories.map((s) => (
                      <ContentCard key={s.slug} href={`/stories/${s.slug}`} imageUrl={s.heroImage} title={s.title} description={s.excerpt} badge={s.category} />
                    ))}
                  </div>
                </div>
              ) : null}

              {results.media.length ? (
                <div>
                  <SectionHead eyebrow="Gallery" title="Photographs" actionHref="/gallery" actionLabel="Open gallery" />
                  <div className="card-grid">
                    {results.media.map((m) => (
                      <ContentCard key={m.slug} href="/gallery" imageUrl={m.imageUrl} title={m.title} description={m.altText} badge={m.category} />
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <div className="empty-state">
              <h3>No results for “{q}”</h3>
              <p>Check the spelling, or try a capital city or a shorter keyword. The directory currently contains country records, learning stories and gallery photographs.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
