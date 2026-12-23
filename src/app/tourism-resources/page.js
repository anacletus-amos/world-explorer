import { ExternalLink } from "lucide-react";
import HeroSlideshow from "@/components/hero/HeroSlideshow.js";
import { listTourismResources } from "@/lib/db/queries.js";
import { HEROES } from "@/lib/images.js";
import { CONTINENTS } from "@/lib/continents.js";
import { TOURISM_VERIFIED_AT } from "@/lib/tourism-resources.js";

export const revalidate = 3600;

export const metadata = {
  title: "Official Tourism Boards & Travel Resources",
  description: "Verified official national tourism websites and global travel reference organisations, listed by continent.",
  alternates: { canonical: "/tourism-resources" },
};

function host(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

export default async function TourismResourcesPage() {
  let countryResources = [];
  let globalResources = [];
  try {
    [countryResources, globalResources] = await Promise.all([
      listTourismResources({ scope: "country" }),
      listTourismResources({ scope: "global" }),
    ]);
  } catch { /* honest empty state below */ }

  const byContinent = new Map();
  for (const r of countryResources) {
    const key = r.continentSlug || "other";
    if (!byContinent.has(key)) byContinent.set(key, []);
    byContinent.get(key).push(r);
  }

  return (
    <>
      <HeroSlideshow
        slides={HEROES.travel}
        eyebrow="Official resources"
        title="Start your research at the source."
        lead="Verified national tourism boards and intergovernmental references. We list a link only after a live check, and we never present World Explorer as an official government site."
        primaryCta={{ href: "#country-boards", label: "Browse country boards" }}
        secondaryCta={{ href: "/travel-guide", label: "Travel guide" }}
        compact
      />

      <section className="section section--tight" id="country-boards">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">Verified {TOURISM_VERIFIED_AT}</p>
            <h2>National tourism boards</h2>
            <p>
              These are official national tourism organisations or government tourism portals. Countries without a verified
              official site are intentionally absent: we do not guess URLs. Each country page shows its own resource, or an
              honest fallback.
            </p>
          </div>

          {globalResources.length ? (
            <div className="resource-group">
              <h3>Global &amp; intergovernmental</h3>
              <ul className="resource-list">
                {globalResources.map((r) => (
                  <li key={r.id}>
                    <a href={r.url} target="_blank" rel="noopener noreferrer">
                      <span><strong>{r.name}</strong><small>{host(r.url)} · {r.sourceReference || "Reference organisation"}</small></span>
                      <ExternalLink size={15} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {CONTINENTS.map((continent) => {
            const list = byContinent.get(continent.slug) || [];
            if (!list.length) return null;
            return (
              <div key={continent.slug} className="resource-group">
                <h3>{continent.name} <span className="resource-group__count">{list.length}</span></h3>
                <ul className="resource-list">
                  {list.map((r) => (
                    <li key={r.id}>
                      <a href={r.url} target="_blank" rel="noopener noreferrer">
                        <span>
                          <strong>{r.name}</strong>
                          <small>
                            {r.countryName || "Global"} · {host(r.url)} · verified {r.lastVerifiedAt || TOURISM_VERIFIED_AT}
                          </small>
                        </span>
                        <ExternalLink size={15} aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}

          {!countryResources.length ? (
            <div className="empty-state">
              <h3>No tourism resources loaded</h3>
              <p>Run <code>npm run seed:tourism</code> to import the verified list.</p>
            </div>
          ) : null}

          <p className="muted-note">
            Listing an organisation is a reference, not a partnership or endorsement. Travel requirements change:
            always confirm visas, safety and health guidance with the relevant government sources.
          </p>
        </div>
      </section>
    </>
  );
}
