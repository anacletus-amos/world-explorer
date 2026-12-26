import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getSession } from "@/lib/auth.js";
import {
  getStats, listCountries, listCountryOptions, listAudit, listAdminMedia, listAdminStories, listUsers, listPlacements,
} from "@/lib/db/queries.js";
import { CountryEditor, SignOutButton } from "@/components/admin/AdminControls.js";
import { PlacementManager } from "@/components/admin/ContentSuite.js";
import {
  AddMediaForm, MediaEditor, MediaThumb, DeleteMediaButton,
  AddStoryForm, StoryEditor, DeleteStoryButton,
  AddCountryForm, DeleteCountryButton,
} from "@/components/admin/ContentManagers.js";
import Pagination from "@/components/ui/Pagination.js";
import { parsePagination, formatNumber } from "@/lib/format.js";

export const metadata = { title: "Admin Dashboard", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

async function safe(fn, fallback) {
  try { return await fn(); } catch (err) {
    console.error("[admin] dashboard query failed:", err?.message || err);
    return fallback;
  }
}

function truncate(value, n = 90) {
  const s = String(value || "");
  return s.length > n ? `${s.slice(0, n)}…` : s;
}

export default async function AdminDashboardPage({ searchParams }) {
  const session = await getSession();
  if (!session) redirect("/admin/login?next=/admin");

  const sp = await searchParams;
  const q = sp.q || "";
  const mq = sp.mq || "";
  const sq = sp.sq || "";
  const countriesPage = parsePagination(new URLSearchParams(sp), { defaultLimit: 25, defaultPage: sp.page });
  const mediaPage = parsePagination(new URLSearchParams({ page: sp.mpage || "1", limit: "12" }), { defaultLimit: 12 });
  const storiesPage = parsePagination(new URLSearchParams({ page: sp.spage || "1", limit: "12" }), { defaultLimit: 12 });

  const [stats, countriesResult, audit, users, mediaResult, storiesResult, allCountries] = await Promise.all([
    safe(() => getStats(), null),
    safe(() => listCountries({ q, page: countriesPage.page, limit: countriesPage.limit, sort: "name", onlyPublished: false }), { data: [], meta: { page: 1, limit: 25, total: 0, totalPages: 1 } }),
    safe(() => listAudit(10), []),
    safe(() => listUsers(), []),
    safe(() => listAdminMedia({ q: mq, page: mediaPage.page, limit: mediaPage.limit }), { data: [], meta: { page: 1, limit: 12, total: 0, totalPages: 1 } }),
    safe(() => listAdminStories({ q: sq, page: storiesPage.page, limit: storiesPage.limit }), { data: [], meta: { page: 1, limit: 12, total: 0, totalPages: 1 } }),
    safe(() => listCountryOptions(), []),
  ]);
  const countryOptions = allCountries;

  let placementsByMedia = new Map();
  try {
    const ids = mediaResult.data.map((m) => m.id);
    if (ids.length) {
      const placements = await listPlacements({ mediaIds: ids, limit: 1000 });
      placementsByMedia = placements.reduce((map, p) => {
        if (!map.has(p.mediaId)) map.set(p.mediaId, []);
        map.get(p.mediaId).push(p);
        return map;
      }, new Map());
    }
  } catch { placementsByMedia = new Map(); }

  return (
    <section className="section section--tight">
      <div className="container admin-shell">
        <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap", alignItems: "flex-start" }}>
          <div>
            <p className="eyebrow">Administration</p>
            <h1 style={{ fontSize: "2.3rem", marginBottom: "0.3rem" }}>Content dashboard</h1>
            <p style={{ color: "var(--muted)", margin: 0 }}>
              Manage every part of the website — media assets, stories and countries — from here.
              All changes save through the authenticated API and are audit-logged.
            </p>
          </div>
          <SignOutButton />
        </div>

        <nav className="chip-row" aria-label="Dashboard sections">
          <a className="chip" href="#media">Media library</a>
          <a className="chip" href="#stories">Stories</a>
          <a className="chip" href="#countries">Countries</a>
          <a className="chip" href="#users">Administrator</a>
          <a className="chip" href="#audit">Audit log</a>
          <Link className="chip" href="/admin/content">Country content, places &amp; tourism</Link>
        </nav>

        {/* ---- Administrator profile ---- */}
        <div id="users" className="search-panel" style={{ margin: 0 }}>
          <p className="eyebrow">Signed in as</p>
          <h2 style={{ fontSize: "1.6rem", marginBottom: "0.2rem" }}>{session.name || "Administrator"}</h2>
          <p style={{ color: "var(--muted)", margin: 0 }}>
            Role: <strong style={{ color: "var(--ink)" }}>{session.role}</strong>
            {session.email ? <> · Email: <strong style={{ color: "var(--ink)" }}>{session.email}</strong></> : null}
            {" "}· Full management rights (media, stories, countries).
          </p>
          {users.length ? (
            <div className="table-wrap" style={{ marginTop: "1rem" }}>
              <table className="data">
                <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col">Created</th></tr></thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.isActive ? "Active" : "Inactive"}</td><td>{u.createdAt}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>

        {!stats ? (
          <div className="empty-state">
            <h3>Database unreachable</h3>
            <p>Statistics could not be loaded. Check the database configuration and run <code>npm run seed</code>.</p>
          </div>
        ) : (
          <>
            <div className="stat-grid" aria-label="Database statistics">
              <div className="stat-card"><div className="stat-num">{formatNumber(stats.countries)}</div><div className="stat-label">Published places</div></div>
              <div className="stat-card"><div className="stat-num">{formatNumber(stats.sovereignStates)}</div><div className="stat-label">Sovereign states</div></div>
              <div className="stat-card"><div className="stat-num">{formatNumber(stats.territories)}</div><div className="stat-label">Territories / dependencies</div></div>
              <div className="stat-card"><div className="stat-num">{formatNumber(stats.unpublishedCountries)}</div><div className="stat-label">Unpublished drafts</div></div>
              <div className="stat-card"><div className="stat-num">{formatNumber(stats.media)}</div><div className="stat-label">Media records</div></div>
              <div className="stat-card"><div className="stat-num">{formatNumber(stats.stories)}</div><div className="stat-label">Published stories</div></div>
              <div className="stat-card"><div className="stat-num">{formatNumber(stats.placements)}</div><div className="stat-label">Image placements</div></div>
              <div className="stat-card"><div className="stat-num">{formatNumber(stats.sections)}</div><div className="stat-label">Country content entries</div></div>
              <div className="stat-card"><div className="stat-num">{formatNumber(stats.places)}</div><div className="stat-label">Destinations, cities &amp; attractions</div></div>
              <div className="stat-card"><div className="stat-num">{formatNumber(stats.tourismResources)}</div><div className="stat-label">Verified tourism resources</div></div>
            </div>

            {/* ---- Media / asset management ---- */}
            <div id="media">
              <h2 style={{ fontSize: "1.9rem" }}>Media library — images &amp; assets</h2>
              <p style={{ color: "var(--muted)" }}>
                Add an image by cloud link or upload it from your device. New assets enter the{" "}
                <Link href="/gallery">Global Gallery</Link> immediately; select a country and the asset is
                also placed on that country’s page — wildlife assets appear in its Wildlife section too
                (for example, a Tanzania wildlife photo appears in the Global Gallery, on the{" "}
                <Link href="/countries/tanzania">Tanzania</Link> page, and in Tanzania’s wildlife images).
              </p>
              <AddMediaForm countries={countryOptions} />

              <form className="filter-bar" method="get" action="/admin" role="search" aria-label="Search media" style={{ marginTop: "1.4rem" }}>
                <input type="hidden" name="page" value={sp.page || "1"} />
                <div className="field">
                  <label htmlFor="mq">Search images by name or description</label>
                  <input className="input" id="mq" name="mq" type="search" defaultValue={mq} placeholder="e.g. elephant, savanna…" />
                </div>
                <button className="btn btn--accent" type="submit">Search media</button>
                {mq ? <Link className="btn btn--ghost" href="/admin#media">Clear</Link> : null}
              </form>

              <p className="results-meta">{formatNumber(mediaResult.meta.total)} media records · Page {mediaResult.meta.page} of {mediaResult.meta.totalPages}</p>
              {mediaResult.data.length ? (
                <>
                  <div className="table-wrap">
                    <table className="data">
                      <thead>
                        <tr><th scope="col">Image</th><th scope="col">Name &amp; description</th><th scope="col">Links</th><th scope="col">Placement</th><th scope="col">Credits</th><th scope="col">Manage</th></tr>
                      </thead>
                      <tbody>
                        {mediaResult.data.map((m) => (
                          <tr key={m.id}>
                            <td><MediaThumb media={m} /></td>
                            <td>
                              <strong>{m.title}</strong>
                              <br /><span style={{ color: "var(--muted)", fontSize: "0.85rem" }}>{truncate(m.altText) || "No description yet"}</span>
                              <br /><span style={{ color: "var(--muted)", fontSize: "0.8rem" }}>slug: {m.slug}</span>
                            </td>
                            <td>
                              <span style={{ fontSize: "0.8rem", wordBreak: "break-all" }}>{truncate(m.imageUrl, 60)}</span>
                              <br />
                              <a href={m.imageUrl.startsWith("http") ? m.imageUrl : m.imageUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "0.82rem", display: "inline-flex", gap: "0.25rem", alignItems: "center" }}>
                                Open image <ExternalLink size={12} aria-hidden="true" />
                              </a>
                              {m.sourceUrl ? (
                                <><br /><a href={m.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "0.82rem", display: "inline-flex", gap: "0.25rem", alignItems: "center" }}>
                                  Cloud/source <ExternalLink size={12} aria-hidden="true" />
                                </a></>
                              ) : null}
                            </td>
                            <td>
                              <span className="pill pill--live">{m.category}</span>
                              <br /><span style={{ fontSize: "0.85rem" }}>{m.countrySlug ? <Link href={`/countries/${m.countrySlug}`}>{countryOptions.find((c) => c.slug === m.countrySlug)?.name || m.countrySlug}</Link> : "Gallery only"}</span>
                            </td>
                            <td style={{ fontSize: "0.85rem" }}>
                              {m.photographer ? <>By {m.photographer}<br /></> : <span style={{ color: "var(--muted)" }}>Photographer not recorded<br /></span>}
                              {m.license ? <>{m.license}<br /></> : null}
                              {m.attribution ? truncate(m.attribution, 50) : null}
                            </td>
                            <td>
                              <div style={{ display: "grid", gap: "0.5rem" }}>
                                <details className="admin-edit">
                                  <summary>Edit image</summary>
                                  <div style={{ marginTop: "0.8rem", minWidth: 300 }}>
                                    <MediaEditor media={m} countries={countryOptions} />
                                    <PlacementManager media={m} countries={countryOptions} initialPlacements={placementsByMedia.get(m.id) || []} />
                                  </div>
                                </details>
                                <DeleteMediaButton media={m} />
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Pagination basePath="/admin" params={{ q, mq, sq }} page={mediaResult.meta.page} totalPages={mediaResult.meta.totalPages} pageParam="mpage" />
                </>
              ) : (
                <div className="empty-state"><p>No media records match. Add your first image above — by link or upload.</p></div>
              )}
            </div>

            {/* ---- Stories ---- */}
            <div id="stories">
              <h2 style={{ fontSize: "1.9rem" }}>Stories</h2>
              <p style={{ color: "var(--muted)" }}>Create, edit, publish/unpublish or delete learning stories. Published stories appear instantly at <Link href="/stories">/stories</Link>.</p>
              <AddStoryForm />
              <form className="filter-bar" method="get" action="/admin" role="search" aria-label="Search stories" style={{ marginTop: "1.4rem" }}>
                <div className="field">
                  <label htmlFor="sq">Search stories</label>
                  <input className="input" id="sq" name="sq" type="search" defaultValue={sq} placeholder="Title or excerpt…" />
                </div>
                <button className="btn btn--accent" type="submit">Search stories</button>
                {sq ? <Link className="btn btn--ghost" href="/admin#stories">Clear</Link> : null}
              </form>
              {storiesResult.data.length ? (
                <div className="table-wrap">
                  <table className="data">
                    <thead><tr><th scope="col">Story</th><th scope="col">Category</th><th scope="col">Status</th><th scope="col">Manage</th></tr></thead>
                    <tbody>
                      {storiesResult.data.map((s) => (
                        <tr key={s.slug}>
                          <td><strong>{s.title}</strong><br /><span style={{ color: "var(--muted)", fontSize: "0.85rem" }}>{truncate(s.excerpt)}</span><br /><Link href={`/stories/${s.slug}`} style={{ fontSize: "0.82rem" }}>Public page</Link></td>
                          <td>{s.category}</td>
                          <td><span className={`pill ${s.isPublished ? "pill--live" : "pill--draft"}`}>{s.isPublished ? "Published" : "Draft"}</span></td>
                          <td>
                            <div style={{ display: "grid", gap: "0.5rem" }}>
                              <details className="admin-edit">
                                <summary>Edit story</summary>
                                <div style={{ marginTop: "0.8rem", minWidth: 300 }}><StoryEditor story={s} /></div>
                              </details>
                              <DeleteStoryButton story={s} />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <div className="empty-state"><p>No stories found.</p></div>}
            </div>

            {/* ---- Countries ---- */}
            <div id="countries">
              <h2 style={{ fontSize: "1.9rem" }}>Countries &amp; territories</h2>
              <p style={{ color: "var(--muted)" }}>Search, edit (capital, description, publish state) or delete records. Dataset records can be restored any time with <code>npm run seed</code>.</p>
              <AddCountryForm />
              <form className="filter-bar" method="get" action="/admin" role="search" aria-label="Search countries to manage" style={{ marginTop: "1.4rem" }}>
                <div className="field">
                  <label htmlFor="admin-q">Search places to manage</label>
                  <input className="input" id="admin-q" name="q" type="search" defaultValue={q} placeholder="Name or capital…" />
                </div>
                <button className="btn btn--accent" type="submit">Search</button>
                {q ? <Link className="btn btn--ghost" href="/admin">Clear</Link> : null}
              </form>

              <p className="results-meta">{formatNumber(countriesResult.meta.total)} records · Page {countriesResult.meta.page} of {countriesResult.meta.totalPages}. Publication toggles and edits apply immediately and are audit-logged.</p>
              {countriesResult.data.length ? (
                <>
                  <div className="table-wrap">
                    <table className="data">
                      <thead>
                        <tr><th scope="col">Place</th><th scope="col">Continent</th><th scope="col">Capital</th><th scope="col">Status</th><th scope="col">Edit</th><th scope="col">Delete</th></tr>
                      </thead>
                      <tbody>
                        {countriesResult.data.map((c) => (
                          <tr key={c.slug}>
                            <td><strong>{c.name}</strong><br /><span style={{ color: "var(--muted)", fontSize: "0.85rem" }}>{c.slug} · {c.independent ? "Sovereign" : "Territory"}</span></td>
                            <td>{c.continent}</td>
                            <td>{c.capital || "—"}</td>
                            <td><span className={`pill ${c.isPublished ? "pill--live" : "pill--draft"}`}>{c.isPublished ? "Published" : "Draft"}</span></td>
                            <td>
                              <details className="admin-edit">
                                <summary>Edit {c.name}</summary>
                                <div style={{ marginTop: "0.8rem", minWidth: 280 }}>
                                  <CountryEditor country={c} />
                                </div>
                              </details>
                            </td>
                            <td><DeleteCountryButton country={c} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Pagination basePath="/admin" params={{ q, mq, sq }} page={countriesResult.meta.page} totalPages={countriesResult.meta.totalPages} />
                </>
              ) : (
                <div className="empty-state"><p>No country records match. Run <code>npm run seed</code> if the database is empty.</p></div>
              )}
            </div>

            {/* ---- Audit ---- */}
            <div id="audit">
              <h2 style={{ fontSize: "1.9rem" }}>Recent audit log</h2>
              {audit.length ? (
                <div className="table-wrap">
                  <table className="data">
                    <thead><tr><th scope="col">When</th><th scope="col">Actor</th><th scope="col">Action</th><th scope="col">Entity</th><th scope="col">Details</th></tr></thead>
                    <tbody>
                      {audit.map((a) => (
                        <tr key={a.id}><td>{a.createdAt}</td><td>{a.actor || "—"}</td><td>{a.action}</td><td>{a.entity} / {a.entitySlug || "—"}</td><td>{a.details}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <div className="empty-state"><p>No administrator actions recorded yet.</p></div>}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
