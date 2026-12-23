import { ExternalLink } from "lucide-react";
import { getCountryTourismCached } from "@/lib/country-data.js";

function host(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

/**
 * Country-specific footer band. Every country page shows its own verified
 * official tourism resource, or an honest fallback when none is verified.
 * This is a reference link, not an endorsement or partnership.
 */
export default async function CountryFooter({ country }) {
  let resources = [];
  try { resources = await getCountryTourismCached(country.slug); } catch { resources = []; }

  return (
    <section className="country-footer" aria-label={`Official tourism resources for ${country.name}`}>
      <div className="container country-footer__grid">
        <div>
          <p className="eyebrow">Official sources</p>
          <h2>{country.name}: plan with verified resources</h2>
          <p>
            Official tourism boards and government portals are listed only after verification.
            World Explorer is independent and is not affiliated with any of these organisations.
          </p>
        </div>
        <div>
          {resources.length ? (
            <ul className="country-footer__links">
              {resources.map((r) => (
                <li key={r.id}>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${r.name} — official website, opens in a new tab`}
                  >
                    <span>
                      <strong>{r.name}</strong>
                      <small>{host(r.url)} · verified {r.lastVerifiedAt || "recently"}</small>
                    </span>
                    <ExternalLink size={16} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="country-footer__fallback">
              Official tourism website not yet verified for {country.name}. We do not guess or invent official links.
              Check your government&apos;s foreign-affairs travel advice in the meantime.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
