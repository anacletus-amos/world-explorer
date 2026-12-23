import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth.js";
import { listCountries } from "@/lib/db/queries.js";
import { CountryContentManager, PlaceManager, TourismManager } from "@/components/admin/ContentSuite.js";

export const metadata = { title: "Admin Content", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login?next=/admin/content");

  let countries = [];
  try {
    countries = (await listCountries({ limit: 300, sort: "name" })).data.map((c) => ({ slug: c.slug, name: c.name }));
  } catch { countries = []; }

  return (
    <section className="section section--tight">
      <div className="container admin-shell">
        <div className="admin-shell__head">
          <div>
            <p className="eyebrow">Administration</p>
            <h1>Content, places &amp; tourism</h1>
            <p className="muted-note">
              Add sourced country content, create destination/city/attraction pages, and manage the official tourism links
              shown on country pages and in the footer.
            </p>
          </div>
          <Link className="btn btn--ghost" href="/admin">Back to dashboard</Link>
        </div>

        <nav className="chip-row" aria-label="Admin content sections">
          <a className="chip" href="#country-content">Country content</a>
          <a className="chip" href="#places">Places</a>
          <a className="chip" href="#tourism">Tourism resources</a>
        </nav>

        {!countries.length ? (
          <div className="empty-state"><h3>No countries loaded</h3><p>Run <code>npm run seed</code> before adding content.</p></div>
        ) : (
          <>
            <div id="country-content"><CountryContentManager countries={countries} /></div>
            <div id="places"><PlaceManager countries={countries} /></div>
            <div id="tourism"><TourismManager countries={countries} /></div>
          </>
        )}
      </div>
    </section>
  );
}
