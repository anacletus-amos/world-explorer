"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Save, Trash2, Plus, RefreshCw } from "lucide-react";
import { PLACEMENT_LOCATIONS, IMAGE_ROLES, placementLocation, placementRoute } from "@/lib/placements.js";
import { COUNTRY_SECTIONS, PLACE_TYPES } from "@/lib/country-sections.js";
import { VERIFICATION_STATUSES } from "@/lib/tourism-resources.js";

async function request(url, options = {}) {
  const res = await fetch(url, options);
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(payload?.error?.message || `Request failed (${res.status}).`);
  return payload;
}

function CountryOptions({ countries, includeAll = false }) {
  return (
    <>
      {includeAll ? <option value="">All countries / global</option> : null}
      {countries.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
    </>
  );
}

function Feedback({ error, notice }) {
  return (
    <>
      {error ? <div className="alert alert--error" role="alert" style={{ margin: 0 }}>{error}</div> : null}
      {notice ? <div className="alert alert--ok" role="status" style={{ margin: 0 }}>{notice}</div> : null}
    </>
  );
}

function useMutation() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const run = useCallback(async (fn, successMessage = "Saved.") => {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await fn();
      setNotice(successMessage);
      return result;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, notice, run, setError, setNotice };
}

/* =========================================================
   Media placements
   ========================================================= */

function PlacementFields({ form, setForm, countries }) {
  const def = placementLocation(form.placementLocation);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value ?? "" }));
  return (
    <>
      <div className="admin-grid">
        <div className="field">
          <label className="form-label" htmlFor={`pl-location-${form.id || "new"}`}>Placement location</label>
          <select id={`pl-location-${form.id || "new"}`} className="select" value={form.placementLocation} onChange={set("placementLocation")}>
            {PLACEMENT_LOCATIONS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
          {def ? <small className="field-hint">Suggested route: {def.route} · section: {def.section} · role: {def.role}</small> : null}
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`pl-country-${form.id || "new"}`}>Country</label>
          <select id={`pl-country-${form.id || "new"}`} className="select" value={form.countrySlug || ""} onChange={set("countrySlug")}>
            <option value="">No country (global)</option>
            <CountryOptions countries={countries} />
          </select>
          {def?.countryRequired && !form.countrySlug ? <small className="field-hint field-hint--warn">This placement requires a country.</small> : null}
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`pl-route-${form.id || "new"}`}>Page route</label>
          <input id={`pl-route-${form.id || "new"}`} className="input" value={form.pageRoute} onChange={set("pageRoute")} placeholder={def ? placementRoute(def.value, { countrySlug: form.countrySlug }) : "/gallery"} />
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`pl-section-${form.id || "new"}`}>Section identifier</label>
          <input id={`pl-section-${form.id || "new"}`} className="input" value={form.sectionIdentifier} onChange={set("sectionIdentifier")} placeholder={def?.section || "global-gallery"} />
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`pl-role-${form.id || "new"}`}>Image role</label>
          <select id={`pl-role-${form.id || "new"}`} className="select" value={form.imageRole} onChange={set("imageRole")}>
            {IMAGE_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`pl-order-${form.id || "new"}`}>Display order</label>
          <input id={`pl-order-${form.id || "new"}`} className="input" type="number" value={form.displayOrder} onChange={set("displayOrder")} />
        </div>
      </div>
      <div className="chip-row">
        <label className="check-inline"><input type="checkbox" checked={form.isGlobal} onChange={set("isGlobal")} /> Eligible for Global Gallery</label>
        <label className="check-inline"><input type="checkbox" checked={form.isPublished} onChange={set("isPublished")} /> Published</label>
      </div>
    </>
  );
}

export function PlacementManager({ media, countries, initialPlacements = [] }) {
  const [placements, setPlacements] = useState(initialPlacements);
  const [adding, setAdding] = useState(false);
  const { busy, error, notice, run } = useMutation();
  const blank = {
    placementLocation: "global_gallery", countrySlug: media.countrySlug || "", pageRoute: "/gallery",
    sectionIdentifier: "global-gallery", imageRole: "gallery", displayOrder: 0, isGlobal: true, isPublished: true,
  };
  const [form, setForm] = useState(blank);

  async function add(e) {
    e.preventDefault();
    const result = await run(async () => {
      const payload = await request("/api/v1/admin/placements", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaId: media.id, ...form }),
      });
      setPlacements((list) => [...list, payload.data]);
      setForm(blank);
      setAdding(false);
      return payload;
    }, "Placement added.");
    return result;
  }

  async function remove(placement) {
    if (!window.confirm(`Remove the placement “${placement.placementLocation}” (${placement.pageRoute})? The image itself is kept.`)) return;
    await run(async () => {
      await request(`/api/v1/admin/placements?id=${placement.id}`, { method: "DELETE" });
      setPlacements((list) => list.filter((p) => p.id !== placement.id));
    }, "Placement removed.");
  }

  async function save(placement, patch) {
    const payload = await run(async () => request("/api/v1/admin/placements", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: placement.id, ...patch }),
    }), "Placement saved.");
    if (payload) setPlacements((list) => list.map((p) => (p.id === placement.id ? payload.data : p)));
  }

  return (
    <div className="admin-subpanel">
      <div className="admin-subpanel__head">
        <strong>Where this image is used ({placements.length})</strong>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setAdding((v) => !v)}>
          {adding ? "Cancel" : <><Plus size={14} aria-hidden="true" /> Add placement</>}
        </button>
      </div>
      <Feedback error={error} notice={notice} />
      {placements.length ? (
        <ul className="placement-list">
          {placements.map((p) => (
            <li key={p.id}>
              <div className="placement-list__summary">
                <span>
                  <strong>{p.placementLocation}</strong>
                  {p.countrySlug ? <> · <Link href={`/countries/${p.countrySlug}`}>{p.countrySlug}</Link></> : " · global"}
                  <br /><small>{p.pageRoute} · section {p.sectionIdentifier || "—"} · {p.imageRole}</small>
                </span>
                <span className="chip-row">
                  {p.isGlobal ? <span className="pill pill--live">Global Gallery</span> : null}
                  <span className={`pill ${p.isPublished ? "pill--live" : "pill--draft"}`}>{p.isPublished ? "Published" : "Draft"}</span>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => remove(p)} disabled={busy} aria-label={`Remove placement ${p.placementLocation} for ${media.title}`}>
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </span>
              </div>
              <details className="admin-edit">
                <summary>Edit placement</summary>
                <PlacementEditForm placement={p} countries={countries} onSave={(patch) => save(p, patch)} busy={busy} />
              </details>
            </li>
          ))}
        </ul>
      ) : <p className="field-hint">No placements yet.</p>}

      {adding ? (
        <form className="form-stack" onSubmit={add} aria-label={`Add placement for ${media.title}`}>
          <PlacementFields form={form} setForm={setForm} countries={countries} />
          <div><button className="btn btn--accent btn--sm" type="submit" disabled={busy}><Plus size={15} aria-hidden="true" /> {busy ? "Adding…" : "Add placement"}</button></div>
        </form>
      ) : null}
    </div>
  );
}

function PlacementEditForm({ placement, countries, onSave, busy }) {
  const [form, setForm] = useState({
    placementLocation: placement.placementLocation || "global_gallery",
    countrySlug: placement.countrySlug || "",
    pageRoute: placement.pageRoute || "",
    sectionIdentifier: placement.sectionIdentifier || "",
    imageRole: placement.imageRole || "gallery",
    displayOrder: placement.displayOrder || 0,
    isGlobal: Boolean(placement.isGlobal),
    isPublished: Boolean(placement.isPublished),
  });
  return (
    <form
      className="form-stack"
      style={{ marginTop: "0.8rem" }}
      onSubmit={(e) => { e.preventDefault(); onSave(form); }}
      aria-label={`Edit placement ${placement.id}`}
    >
      <PlacementFields form={{ ...form, id: placement.id }} setForm={setForm} countries={countries} />
      <div><button className="btn btn--accent btn--sm" type="submit" disabled={busy}><Save size={15} aria-hidden="true" /> Save placement</button></div>
    </form>
  );
}

/* =========================================================
   Country editorial content
   ========================================================= */

function SectionFields({ form, setForm }) {
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value ?? "" }));
  return (
    <>
      <div className="admin-grid">
        <div className="field">
          <label className="form-label" htmlFor={`sc-section-${form.id || "new"}`}>Country section</label>
          <select id={`sc-section-${form.id || "new"}`} className="select" value={form.section} onChange={set("section")}>
            {COUNTRY_SECTIONS.map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`sc-order-${form.id || "new"}`}>Display order</label>
          <input id={`sc-order-${form.id || "new"}`} className="input" type="number" value={form.sortOrder} onChange={set("sortOrder")} />
        </div>
      </div>
      <div className="field">
        <label className="form-label" htmlFor={`sc-title-${form.id || "new"}`}>Title</label>
        <input id={`sc-title-${form.id || "new"}`} className="input" value={form.title} onChange={set("title")} maxLength={300} required />
      </div>
      <div className="field">
        <label className="form-label" htmlFor={`sc-body-${form.id || "new"}`}>Body (blank line = new paragraph)</label>
        <textarea id={`sc-body-${form.id || "new"}`} className="textarea" rows={5} value={form.body} onChange={set("body")} maxLength={60000} />
      </div>
      <label className="check-inline"><input type="checkbox" checked={form.isPublished} onChange={set("isPublished")} /> Published</label>
    </>
  );
}

export function CountryContentManager({ countries }) {
  const [country, setCountry] = useState(countries[0]?.slug || "");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ section: "culture", title: "", body: "", sortOrder: 0, isPublished: true });
  const { busy, error, notice, run } = useMutation();

  const load = useCallback(async () => {
    if (!country) return;
    setLoading(true);
    try {
      const payload = await request(`/api/v1/admin/country-content?country=${encodeURIComponent(country)}`);
      setItems(payload.data || []);
    } catch { setItems([]); } finally { setLoading(false); }
  }, [country]);

  useEffect(() => { load(); }, [load]);

  async function add(e) {
    e.preventDefault();
    const payload = await run(() => request("/api/v1/admin/country-content", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ countrySlug: country, ...form }),
    }), "Content entry created.");
    if (payload) {
      setItems((list) => [...list, payload.data]);
      setForm({ section: form.section, title: "", body: "", sortOrder: 0, isPublished: true });
    }
  }

  async function save(item, patch) {
    const payload = await run(() => request("/api/v1/admin/country-content", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, ...patch }),
    }), "Content entry saved.");
    if (payload) setItems((list) => list.map((i) => (i.id === item.id ? payload.data : i)));
  }

  async function remove(item) {
    if (!window.confirm(`Delete “${item.title}” from ${country}? This cannot be undone.`)) return;
    await run(async () => {
      await request(`/api/v1/admin/country-content?id=${item.id}`, { method: "DELETE" });
      setItems((list) => list.filter((i) => i.id !== item.id));
    }, "Content entry deleted.");
  }

  return (
    <div className="admin-suite">
      <h2>Country content</h2>
      <p className="muted-note">Sourced editorial entries for each country section (culture, history, wildlife…). Only published entries appear on the public pages.</p>
      <div className="filter-bar" style={{ margin: 0 }}>
        <div className="field">
          <label htmlFor="cc-country">Country</label>
          <select id="cc-country" className="select" value={country} onChange={(e) => setCountry(e.target.value)}>
            <CountryOptions countries={countries} />
          </select>
        </div>
        <button type="button" className="btn btn--ghost" onClick={load} disabled={loading}>
          <RefreshCw size={15} aria-hidden="true" /> {loading ? "Loading…" : "Reload entries"}
        </button>
      </div>
      <Feedback error={error} notice={notice} />

      <form className="form-stack search-panel" onSubmit={add} aria-label="Add country content">
        <h3 style={{ margin: 0 }}>Add content for {country || "…"}</h3>
        <SectionFields form={form} setForm={setForm} />
        <div><button className="btn btn--accent btn--sm" type="submit" disabled={busy || !country}><Plus size={15} aria-hidden="true" /> {busy ? "Creating…" : "Create entry"}</button></div>
      </form>

      <div className="admin-list">
        {items.length ? items.map((item) => (
          <details key={item.id} className="admin-edit">
            <summary>
              <span className="pill pill--draft">{item.section}</span> {item.title} {item.isPublished ? null : <span className="pill pill--draft">Draft</span>}
            </summary>
            <div style={{ marginTop: "0.8rem" }}>
              <SectionEditor item={item} onSave={(patch) => save(item, patch)} busy={busy} />
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => remove(item)} disabled={busy} style={{ marginTop: "0.6rem" }}>
                <Trash2 size={14} aria-hidden="true" /> Delete entry
              </button>
            </div>
          </details>
        )) : <p className="field-hint">{loading ? "Loading…" : `No content entries for ${country || "this country"} yet.`}</p>}
      </div>
    </div>
  );
}

function SectionEditor({ item, onSave, busy }) {
  const [form, setForm] = useState({
    section: item.section, title: item.title, body: item.body || "", sortOrder: item.sortOrder, isPublished: item.isPublished,
  });
  return (
    <form className="form-stack" onSubmit={(e) => { e.preventDefault(); onSave(form); }} aria-label={`Edit ${item.title}`}>
      <SectionFields form={form} setForm={setForm} />
      <div><button className="btn btn--accent btn--sm" type="submit" disabled={busy}><Save size={15} aria-hidden="true" /> Save entry</button></div>
    </form>
  );
}

/* =========================================================
   Places (destinations / cities / attractions)
   ========================================================= */

function PlaceFields({ form, setForm }) {
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value ?? "" }));
  return (
    <>
      <div className="admin-grid">
        <div className="field">
          <label className="form-label" htmlFor={`pl-type-${form.id || "new"}`}>Type</label>
          <select id={`pl-type-${form.id || "new"}`} className="select" value={form.type} onChange={set("type")}>
            {PLACE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`pl-name-${form.id || "new"}`}>Name</label>
          <input id={`pl-name-${form.id || "new"}`} className="input" value={form.name} onChange={set("name")} maxLength={300} required />
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`pl-lat-${form.id || "new"}`}>Latitude (optional)</label>
          <input id={`pl-lat-${form.id || "new"}`} className="input" type="number" step="any" value={form.lat ?? ""} onChange={set("lat")} placeholder="e.g. -3.3869" />
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`pl-lng-${form.id || "new"}`}>Longitude (optional)</label>
          <input id={`pl-lng-${form.id || "new"}`} className="input" type="number" step="any" value={form.lng ?? ""} onChange={set("lng")} placeholder="e.g. 36.6829" />
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`pl-order-${form.id || "new"}`}>Display order</label>
          <input id={`pl-order-${form.id || "new"}`} className="input" type="number" value={form.sortOrder} onChange={set("sortOrder")} />
        </div>
      </div>
      <div className="field">
        <label className="form-label" htmlFor={`pl-summary-${form.id || "new"}`}>Short summary</label>
        <input id={`pl-summary-${form.id || "new"}`} className="input" value={form.summary} onChange={set("summary")} maxLength={2000} />
      </div>
      <div className="field">
        <label className="form-label" htmlFor={`pl-desc-${form.id || "new"}`}>Description</label>
        <textarea id={`pl-desc-${form.id || "new"}`} className="textarea" rows={4} value={form.description} onChange={set("description")} maxLength={60000} />
      </div>
      <div className="chip-row">
        <label className="check-inline"><input type="checkbox" checked={form.isFeatured} onChange={set("isFeatured")} /> Featured</label>
        <label className="check-inline"><input type="checkbox" checked={form.isPublished} onChange={set("isPublished")} /> Published</label>
      </div>
    </>
  );
}

export function PlaceManager({ countries }) {
  const [country, setCountry] = useState(countries[0]?.slug || "");
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ type: "destination", name: "", summary: "", description: "", lat: "", lng: "", sortOrder: 0, isFeatured: false, isPublished: true });
  const { busy, error, notice, run } = useMutation();

  const load = useCallback(async () => {
    if (!country) return;
    try {
      const payload = await request(`/api/v1/admin/places?country=${encodeURIComponent(country)}`);
      setItems(payload.data || []);
    } catch { setItems([]); }
  }, [country]);

  useEffect(() => { load(); }, [load]);

  async function add(e) {
    e.preventDefault();
    const payload = await run(() => request("/api/v1/admin/places", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ countrySlug: country, ...form }),
    }), "Place created.");
    if (payload) {
      setItems((list) => [...list, payload.data]);
      setForm({ ...form, name: "", summary: "", description: "", lat: "", lng: "" });
    }
  }

  async function save(item, patch) {
    const payload = await run(() => request("/api/v1/admin/places", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, ...patch }),
    }), "Place saved.");
    if (payload) setItems((list) => list.map((i) => (i.id === item.id ? payload.data : i)));
  }

  async function remove(item) {
    if (!window.confirm(`Delete place “${item.name}”? Its detail page will return 404.`)) return;
    await run(async () => {
      await request(`/api/v1/admin/places?id=${item.id}`, { method: "DELETE" });
      setItems((list) => list.filter((i) => i.id !== item.id));
    }, "Place deleted.");
  }

  return (
    <div className="admin-suite">
      <h2>Places: destinations, cities &amp; attractions</h2>
      <p className="muted-note">Each entry gets its own detail page under the country. The capital city already has a page derived from the country record.</p>
      <div className="filter-bar" style={{ margin: 0 }}>
        <div className="field">
          <label htmlFor="place-country">Country</label>
          <select id="place-country" className="select" value={country} onChange={(e) => setCountry(e.target.value)}>
            <CountryOptions countries={countries} />
          </select>
        </div>
        <button type="button" className="btn btn--ghost" onClick={load}><RefreshCw size={15} aria-hidden="true" /> Reload</button>
      </div>
      <Feedback error={error} notice={notice} />

      <form className="form-stack search-panel" onSubmit={add} aria-label="Add place">
        <h3 style={{ margin: 0 }}>Add a place in {country || "…"}</h3>
        <PlaceFields form={form} setForm={setForm} />
        <div><button className="btn btn--accent btn--sm" type="submit" disabled={busy || !country}><Plus size={15} aria-hidden="true" /> {busy ? "Creating…" : "Create place"}</button></div>
      </form>

      <div className="admin-list">
        {items.length ? items.map((item) => (
          <details key={item.id} className="admin-edit">
            <summary>
              <span className="pill pill--draft">{item.type}</span> {item.name} {item.isPublished ? null : <span className="pill pill--draft">Draft</span>}
            </summary>
            <div style={{ marginTop: "0.8rem" }}>
              <Link href={`/countries/${country}/${item.type === "city" ? "cities" : item.type === "destination" ? "destinations" : "attractions"}/${item.slug}`} className="btn btn--ghost btn--sm">Open public page</Link>
              <PlaceEditor item={item} onSave={(patch) => save(item, patch)} busy={busy} />
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => remove(item)} disabled={busy} style={{ marginTop: "0.6rem" }}>
                <Trash2 size={14} aria-hidden="true" /> Delete place
              </button>
            </div>
          </details>
        )) : <p className="field-hint">No places recorded for {country || "this country"} yet.</p>}
      </div>
    </div>
  );
}

function PlaceEditor({ item, onSave, busy }) {
  const [form, setForm] = useState({
    type: item.type, name: item.name, summary: item.summary || "", description: item.description || "",
    lat: item.lat ?? "", lng: item.lng ?? "", sortOrder: item.sortOrder, isFeatured: item.isFeatured, isPublished: item.isPublished,
  });
  return (
    <form className="form-stack" style={{ marginTop: "0.8rem" }} onSubmit={(e) => { e.preventDefault(); onSave(form); }} aria-label={`Edit ${item.name}`}>
      <PlaceFields form={{ ...form, id: item.id }} setForm={setForm} />
      <div><button className="btn btn--accent btn--sm" type="submit" disabled={busy}><Save size={15} aria-hidden="true" /> Save place</button></div>
    </form>
  );
}

/* =========================================================
   Tourism resources
   ========================================================= */

function TourismFields({ form, setForm, countries }) {
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value ?? "" }));
  return (
    <>
      <div className="admin-grid">
        <div className="field">
          <label className="form-label" htmlFor={`t-country-${form.id || "new"}`}>Country (blank = global)</label>
          <select id={`t-country-${form.id || "new"}`} className="select" value={form.countrySlug || ""} onChange={set("countrySlug")}>
            <option value="">Global / intergovernmental</option>
            <CountryOptions countries={countries} />
          </select>
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`t-status-${form.id || "new"}`}>Verification status</label>
          <select id={`t-status-${form.id || "new"}`} className="select" value={form.verificationStatus} onChange={set("verificationStatus")}>
            {VERIFICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`t-verified-${form.id || "new"}`}>Last verified (YYYY-MM-DD)</label>
          <input id={`t-verified-${form.id || "new"}`} className="input" value={form.lastVerifiedAt || ""} onChange={set("lastVerifiedAt")} placeholder="2026-12-23" />
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`t-order-${form.id || "new"}`}>Display order</label>
          <input id={`t-order-${form.id || "new"}`} className="input" type="number" value={form.sortOrder} onChange={set("sortOrder")} />
        </div>
      </div>
      <div className="field">
        <label className="form-label" htmlFor={`t-name-${form.id || "new"}`}>Organisation name</label>
        <input id={`t-name-${form.id || "new"}`} className="input" value={form.name} onChange={set("name")} maxLength={300} required />
      </div>
      <div className="field">
        <label className="form-label" htmlFor={`t-url-${form.id || "new"}`}>Official https URL</label>
        <input id={`t-url-${form.id || "new"}`} className="input" type="url" value={form.url} onChange={set("url")} required placeholder="https://…" />
      </div>
      <div className="field">
        <label className="form-label" htmlFor={`t-source-${form.id || "new"}`}>Source / verification reference</label>
        <input id={`t-source-${form.id || "new"}`} className="input" value={form.sourceReference || ""} onChange={set("sourceReference")} maxLength={1000} placeholder="How was this URL verified?" />
      </div>
      <label className="check-inline"><input type="checkbox" checked={form.isPublished} onChange={set("isPublished")} /> Published</label>
    </>
  );
}

export function TourismManager({ countries }) {
  const [filterCountry, setFilterCountry] = useState("");
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ countrySlug: "", name: "", url: "", sourceReference: "", verificationStatus: "unverified", lastVerifiedAt: "", sortOrder: 0, isPublished: true });
  const { busy, error, notice, run } = useMutation();

  const load = useCallback(async () => {
    try {
      const query = filterCountry ? `?country=${encodeURIComponent(filterCountry)}` : "";
      const payload = await request(`/api/v1/admin/tourism${query}`);
      setItems(payload.data || []);
    } catch { setItems([]); }
  }, [filterCountry]);

  useEffect(() => { load(); }, [load]);

  async function add(e) {
    e.preventDefault();
    const payload = await run(() => request("/api/v1/admin/tourism", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
    }), "Tourism resource created.");
    if (payload) {
      setItems((list) => [...list, payload.data]);
      setForm({ ...form, name: "", url: "", sourceReference: "", lastVerifiedAt: "" });
    }
  }

  async function save(item, patch) {
    const payload = await run(() => request("/api/v1/admin/tourism", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, ...patch }),
    }), "Tourism resource saved.");
    if (payload) setItems((list) => list.map((i) => (i.id === item.id ? payload.data : i)));
  }

  async function remove(item) {
    if (!window.confirm(`Delete the tourism resource “${item.name}”? Country pages will show the honest fallback.`)) return;
    await run(async () => {
      await request(`/api/v1/admin/tourism?id=${item.id}`, { method: "DELETE" });
      setItems((list) => list.filter((i) => i.id !== item.id));
    }, "Tourism resource deleted.");
  }

  return (
    <div className="admin-suite">
      <h2>Official tourism resources</h2>
      <p className="muted-note">
        Only add a URL after opening it yourself and confirming it is the official tourism board or government portal.
        Mark the verification status and date honestly; country pages fall back to “not yet verified” when none exists.
      </p>
      <div className="filter-bar" style={{ margin: 0 }}>
        <div className="field">
          <label htmlFor="tour-filter">Filter by country</label>
          <select id="tour-filter" className="select" value={filterCountry} onChange={(e) => setFilterCountry(e.target.value)}>
            <option value="">All resources</option>
            <CountryOptions countries={countries} />
          </select>
        </div>
        <button type="button" className="btn btn--ghost" onClick={load}><RefreshCw size={15} aria-hidden="true" /> Reload</button>
      </div>
      <Feedback error={error} notice={notice} />

      <form className="form-stack search-panel" onSubmit={add} aria-label="Add tourism resource">
        <h3 style={{ margin: 0 }}>Add resource</h3>
        <TourismFields form={form} setForm={setForm} countries={countries} />
        <div><button className="btn btn--accent btn--sm" type="submit" disabled={busy}><Plus size={15} aria-hidden="true" /> {busy ? "Creating…" : "Create resource"}</button></div>
      </form>

      <div className="admin-list">
        {items.length ? items.map((item) => (
          <details key={item.id} className="admin-edit">
            <summary>
              <span className="pill pill--draft">{item.countryName || "Global"}</span> {item.name}
              <span className={`pill ${item.verificationStatus === "verified" ? "pill--live" : "pill--draft"}`}>{item.verificationStatus}</span>
            </summary>
            <div style={{ marginTop: "0.8rem" }}>
              <p><a href={item.url} target="_blank" rel="noopener noreferrer">{item.url}</a></p>
              <TourismEditor item={item} countries={countries} onSave={(patch) => save(item, patch)} busy={busy} />
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => remove(item)} disabled={busy} style={{ marginTop: "0.6rem" }}>
                <Trash2 size={14} aria-hidden="true" /> Delete resource
              </button>
            </div>
          </details>
        )) : <p className="field-hint">No tourism resources loaded.</p>}
      </div>
    </div>
  );
}

function TourismEditor({ item, countries, onSave, busy }) {
  const [form, setForm] = useState({
    countrySlug: item.countrySlug || "", name: item.name, url: item.url, sourceReference: item.sourceReference || "",
    verificationStatus: item.verificationStatus, lastVerifiedAt: item.lastVerifiedAt || "", sortOrder: item.sortOrder, isPublished: item.isPublished,
  });
  return (
    <form className="form-stack" onSubmit={(e) => { e.preventDefault(); onSave(form); }} aria-label={`Edit ${item.name}`}>
      <TourismFields form={{ ...form, id: item.id }} setForm={setForm} countries={countries} />
      <div><button className="btn btn--accent btn--sm" type="submit" disabled={busy}><Save size={15} aria-hidden="true" /> Save resource</button></div>
    </form>
  );
}
