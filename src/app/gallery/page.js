import HeroSlideshow from "@/components/hero/HeroSlideshow.js";
import GalleryGrid from "@/components/gallery/GalleryGrid.js";
import Pagination from "@/components/ui/Pagination.js";
import { listCountries, listGalleryMedia } from "@/lib/db/queries.js";
import { HEROES, MEDIA_CATEGORIES } from "@/lib/images.js";
import { parsePagination } from "@/lib/format.js";

export const metadata = {
  title: "Global Gallery",
  description: "Travel photography from around the world — filter by category or country. Attribution shown exactly as recorded.",
};

const CATEGORIES = MEDIA_CATEGORIES;

export default async function GalleryPage({ searchParams }) {
  const sp = await searchParams;
  const category = sp.category || "";
  const country = sp.country || "";
  const q = sp.q || "";
  const { page, limit } = parsePagination(new URLSearchParams(sp), { defaultLimit: 24 });

  let result = { data: [], meta: { page, limit, total: 0, totalPages: 1 } };
  let countries = [];
  try {
    result = await listGalleryMedia({ globalOnly: true, category, countrySlug: country, q, page, limit, includeFlags: category === "flag" });
    countries = (await listCountries({ limit: 300, sort: "name" })).data;
  } catch { /* empty state below */ }

  return (
    <>
      <HeroSlideshow
        slides={HEROES.gallery}
        eyebrow="Global Gallery"
        title="The planet, photographed slowly."
        lead="Landscapes, cities, heritage and wild places. Every image carries the attribution recorded in our media library — where none is recorded, we say so."
        primaryCta={{ href: "#gallery-grid", label: "Browse photographs" }}
        compact
      />

      <section className="section" id="gallery-grid">
        <div className="container">
          <form className="filter-bar" method="get" action="/gallery" role="search" aria-label="Filter gallery">
            <div className="field">
              <label htmlFor="gallery-category">Category</label>
              <select className="select" id="gallery-category" name="category" defaultValue={category}>
                <option value="">All categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="gallery-country">Country</label>
              <select className="select" id="gallery-country" name="country" defaultValue={country}>
                <option value="">All countries</option>
                {countries.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="gallery-q">Search images</label>
              <input className="input" id="gallery-q" name="q" type="search" defaultValue={q} placeholder="Title or description…" />
            </div>
            <button className="btn btn--accent" type="submit">Filter gallery</button>
            {(category || country || q) ? <a className="btn btn--ghost" href="/gallery">Clear</a> : null}
          </form>

          <p className="results-meta" aria-live="polite">
            <strong>{result.meta.total}</strong> photograph{result.meta.total === 1 ? "" : "s"} · Page {result.meta.page} of {result.meta.totalPages}
          </p>

          {result.data.length ? (
            <>
              <GalleryGrid items={result.data} />
              <Pagination basePath="/gallery" params={{ category, country, q }} page={result.meta.page} totalPages={result.meta.totalPages} />
            </>
          ) : (
            <div className="empty-state">
              <h3>No photographs match</h3>
              <p>Try another category, or run <code>npm run seed</code> to load the gallery.</p>
            </div>
          )}

          <p style={{ color: "var(--muted)", marginTop: "1.8rem", fontSize: "0.92rem" }}>
            Photography is served from the Unsplash CDN and FlagCDN. Photographer, licence and attribution fields are
            displayed only when present in verified media records; new uploads require those fields to be completed by an administrator.
          </p>
        </div>
      </section>
    </>
  );
}
