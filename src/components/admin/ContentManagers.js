"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Save, Trash2, Upload } from "lucide-react";
import { MEDIA_CATEGORIES } from "@/lib/images.js";
import { CONTINENTS } from "@/lib/continents.js";

/* ---------------- shared bits ---------------- */

function CountrySelect({ id, value, onChange, countries }) {
  return (
    <select id={id} className="select" value={value || ""} onChange={(e) => onChange(e.target.value)}>
      <option value="">No country (Global Gallery only)</option>
      {countries.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
    </select>
  );
}

function CategorySelect({ id, value, onChange }) {
  return (
    <select id={id} className="select" value={value} onChange={(e) => onChange(e.target.value)}>
      {MEDIA_CATEGORIES.map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
    </select>
  );
}

function useBusyRouter() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  return { router, busy, setBusy, error, setError, notice, setNotice };
}

/* ---------------- media: add ---------------- */

export function AddMediaForm({ countries }) {
  const { router, busy, setBusy, error, setError, notice, setNotice } = useBusyRouter();
  const [mode, setMode] = useState("link");
  const [form, setForm] = useState({
    title: "", altText: "", imageUrl: "", sourceUrl: "", photographer: "", license: "", attribution: "",
    countrySlug: "", category: "landscape",
  });
  const [file, setFile] = useState(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value ?? "" }));

  async function onSubmit(e) {
    e.preventDefault();
    setError(""); setNotice(""); setBusy(true);
    try {
      let res;
      if (mode === "upload") {
        if (!file) { setError("Choose an image file from your device first."); return; }
        const fd = new FormData();
        fd.append("file", file);
        for (const [k, v] of Object.entries(form)) fd.append(k, v);
        res = await fetch("/api/v1/admin/media/upload", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/v1/admin/media", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
      }
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) { setError(payload?.error?.message || "Could not add this image."); return; }
      const places = payload?.meta?.placedIn?.join(", ") || "Global Gallery";
      setNotice(`Added “${payload?.data?.title}”. It now appears in: ${places}.`);
      setForm({ title: "", altText: "", imageUrl: "", sourceUrl: "", photographer: "", license: "", attribution: "", countrySlug: "", category: "landscape" });
      setFile(null);
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-stack search-panel" onSubmit={onSubmit} aria-label="Add image or asset">
      <div>
        <h3 style={{ marginBottom: "0.2rem" }}>Add image / asset</h3>
        <p style={{ color: "var(--muted)", margin: 0 }}>
          Add by cloud link or upload from your device. The asset is added to the <strong>Global Gallery</strong> first,
          and — when a country is selected — it also appears on that country’s page (wildlife assets appear in its Wildlife section).
        </p>
      </div>
      <div className="chip-row" role="radiogroup" aria-label="Add method">
        <button type="button" className={`btn btn--sm ${mode === "link" ? "btn--accent" : "btn--ghost"}`} onClick={() => setMode("link")} aria-pressed={mode === "link"}>By image link</button>
        <button type="button" className={`btn btn--sm ${mode === "upload" ? "btn--accent" : "btn--ghost"}`} onClick={() => setMode("upload")} aria-pressed={mode === "upload"}>Upload from device</button>
      </div>
      <div className="field">
        <label className="form-label" htmlFor="new-media-title">Image name</label>
        <input id="new-media-title" className="input" value={form.title || ""} onChange={set("title")} required maxLength={200} placeholder="e.g. Elephants at dusk" />
      </div>
      <div className="field">
        <label className="form-label" htmlFor="new-media-desc">Image description</label>
        <textarea id="new-media-desc" className="textarea" value={form.altText || ""} onChange={set("altText")} maxLength={2000} rows={3} placeholder="What does the image show? Used as alt text and gallery description." />
      </div>
      {mode === "link" ? (
        <div className="field">
          <label className="form-label" htmlFor="new-media-url">Image link (https…)</label>
          <input id="new-media-url" className="input" type="url" value={form.imageUrl || ""} onChange={set("imageUrl")} required placeholder="https://…/image.jpg" />
        </div>
      ) : (
        <div className="field">
          <label className="form-label" htmlFor="new-media-file">Upload image from this device (max 5 MB)</label>
          <input id="new-media-file" className="input" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          {file ? <p style={{ color: "var(--muted)", marginTop: "0.3rem" }}>Selected: {file.name}</p> : null}
        </div>
      )}
      <div className="field">
        <label className="form-label" htmlFor="new-media-source">Cloud / source link (optional)</label>
        <input id="new-media-source" className="input" type="url" value={form.sourceUrl || ""} onChange={set("sourceUrl")} placeholder="https://… (where this asset is stored / published)" />
      </div>
      <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))" }}>
        <div className="field">
          <label className="form-label" htmlFor="new-media-country">Country (placement)</label>
          <CountrySelect id="new-media-country" value={form.countrySlug} onChange={(v) => setForm((f) => ({ ...f, countrySlug: v }))} countries={countries} />
        </div>
        <div className="field">
          <label className="form-label" htmlFor="new-media-category">Category</label>
          <CategorySelect id="new-media-category" value={form.category} onChange={(v) => setForm((f) => ({ ...f, category: v }))} />
        </div>
        <div className="field">
          <label className="form-label" htmlFor="new-media-photographer">Photographer (if known)</label>
          <input id="new-media-photographer" className="input" value={form.photographer || ""} onChange={set("photographer")} maxLength={200} />
        </div>
        <div className="field">
          <label className="form-label" htmlFor="new-media-license">Licence (if known)</label>
          <input id="new-media-license" className="input" value={form.license || ""} onChange={set("license")} maxLength={200} placeholder="e.g. CC BY 4.0 — only if verified" />
        </div>
        <div className="field">
          <label className="form-label" htmlFor="new-media-attribution">Attribution note</label>
          <input id="new-media-attribution" className="input" value={form.attribution || ""} onChange={set("attribution")} maxLength={500} />
        </div>
      </div>
      {error ? <div className="alert alert--error" role="alert" style={{ margin: 0 }}>{error}</div> : null}
      {notice ? <div className="alert alert--ok" role="status" style={{ margin: 0 }}>{notice}</div> : null}
      <div>
        <button className="btn btn--accent" type="submit" disabled={busy}>
          {mode === "upload" ? <Upload size={17} aria-hidden="true" /> : <Save size={17} aria-hidden="true" />}
          {busy ? "Adding…" : "Add to gallery"}
        </button>
      </div>
    </form>
  );
}

/* ---------------- media: edit / delete ---------------- */

export function MediaEditor({ media, countries }) {
  const { router, busy, setBusy, error, setError, notice, setNotice } = useBusyRouter();
  const [form, setForm] = useState({
    title: media.title || "", altText: media.altText || "", imageUrl: media.imageUrl || "",
    sourceUrl: media.sourceUrl || "", photographer: media.photographer || "", license: media.license || "",
    attribution: media.attribution || "", countrySlug: media.countrySlug || "", category: media.category || "landscape",
    destinationSlug: media.destinationSlug || "", citySlug: media.citySlug || "", displayOrder: media.displayOrder || 0,
    isPublished: Boolean(media.isPublished),
  });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value ?? "" }));

  async function onSubmit(e) {
    e.preventDefault();
    setError(""); setNotice(""); setBusy(true);
    try {
      const res = await fetch("/api/v1/admin/media", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: media.id, ...form }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) { setError(payload?.error?.message || "Save failed."); return; }
      const places = payload?.meta?.placedIn?.join(", ") || "Global Gallery";
      setNotice(`Saved. This asset now appears in: ${places}.`);
      router.refresh();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={onSubmit} aria-label={`Edit ${media.title}`}>
      <div className="field">
        <label className="form-label" htmlFor={`m-title-${media.id}`}>Image name</label>
        <input id={`m-title-${media.id}`} className="input" value={form.title || ""} onChange={set("title")} required maxLength={200} />
      </div>
      <div className="field">
        <label className="form-label" htmlFor={`m-desc-${media.id}`}>Image description</label>
        <textarea id={`m-desc-${media.id}`} className="textarea" value={form.altText || ""} onChange={set("altText")} maxLength={2000} rows={3} />
      </div>
      <div className="field">
        <label className="form-label" htmlFor={`m-url-${media.id}`}>Image link</label>
        <input id={`m-url-${media.id}`} className="input" type="text" value={form.imageUrl || ""} onChange={set("imageUrl")} required />
      </div>
      <div className="field">
        <label className="form-label" htmlFor={`m-source-${media.id}`}>Cloud / source link</label>
        <input id={`m-source-${media.id}`} className="input" type="text" value={form.sourceUrl || ""} onChange={set("sourceUrl")} placeholder="https://…" />
      </div>
      <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))" }}>
        <div className="field">
          <label className="form-label" htmlFor={`m-country-${media.id}`}>Country (placement)</label>
          <CountrySelect id={`m-country-${media.id}`} value={form.countrySlug} onChange={(v) => setForm((f) => ({ ...f, countrySlug: v }))} countries={countries} />
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`m-cat-${media.id}`}>Category</label>
          <CategorySelect id={`m-cat-${media.id}`} value={form.category} onChange={(v) => setForm((f) => ({ ...f, category: v }))} />
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`m-photo-${media.id}`}>Photographer</label>
          <input id={`m-photo-${media.id}`} className="input" value={form.photographer || ""} onChange={set("photographer")} maxLength={200} />
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`m-lic-${media.id}`}>Licence</label>
          <input id={`m-lic-${media.id}`} className="input" value={form.license || ""} onChange={set("license")} maxLength={200} />
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`m-attr-${media.id}`}>Attribution</label>
          <input id={`m-attr-${media.id}`} className="input" value={form.attribution || ""} onChange={set("attribution")} maxLength={500} />
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`m-dest-${media.id}`}>Destination slug (optional)</label>
          <input id={`m-dest-${media.id}`} className="input" value={form.destinationSlug || ""} onChange={set("destinationSlug")} maxLength={200} />
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`m-city-${media.id}`}>City slug (optional)</label>
          <input id={`m-city-${media.id}`} className="input" value={form.citySlug || ""} onChange={set("citySlug")} maxLength={200} />
        </div>
        <div className="field">
          <label className="form-label" htmlFor={`m-order-${media.id}`}>Display order</label>
          <input id={`m-order-${media.id}`} className="input" type="number" value={form.displayOrder ?? 0} onChange={set("displayOrder")} />
        </div>
      </div>
      <label className="check-inline">
        <input type="checkbox" checked={!!form.isPublished} onChange={(e) => setForm((f) => ({ ...f, isPublished: e.target.checked }))} />
        Published (visible on public pages)
      </label>
      {error ? <div className="alert alert--error" role="alert" style={{ margin: 0 }}>{error}</div> : null}
      {notice ? <div className="alert alert--ok" role="status" style={{ margin: 0 }}>{notice}</div> : null}
      <div><button className="btn btn--accent btn--sm" type="submit" disabled={busy}><Save size={15} aria-hidden="true" /> {busy ? "Saving…" : "Save image changes"}</button></div>
    </form>
  );
}

export function MediaThumb({ media }) {
  return (
    <Image src={media.imageUrl} alt={media.altText || media.title} width={120} height={84} style={{ borderRadius: 10, objectFit: "cover", background: "var(--sand)" }} />
  );
}

export function DeleteMediaButton({ media }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function onDelete() {
    if (!window.confirm(`Delete “${media.title}” from the media library? This cannot be undone.`)) return;
    setBusy(true);
    try {
      let res = await fetch(`/api/v1/admin/media?id=${media.id}`, { method: "DELETE" });
      if (res.status === 409) {
        const payload = await res.json().catch(() => ({}));
        const message = payload?.error?.message || "This image is still in use.";
        if (!window.confirm(`${message}\n\nDelete the image and all of its placements anyway?`)) return;
        res = await fetch(`/api/v1/admin/media?id=${media.id}&force=1`, { method: "DELETE" });
      }
      if (!res.ok) { window.alert("Delete failed. Please try again."); return; }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <button type="button" className="btn btn--ghost btn--sm" onClick={onDelete} disabled={busy} aria-label={`Delete ${media.title}`}>
      <Trash2 size={15} aria-hidden="true" /> {busy ? "Deleting…" : "Delete"}
    </button>
  );
}

/* ---------------- stories ---------------- */

export function AddStoryForm() {
  const { router, busy, setBusy, error, setError, notice, setNotice } = useBusyRouter();
  const [form, setForm] = useState({ title: "", excerpt: "", body: "", category: "learning", heroImage: "", isPublished: true });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value ?? "" }));

  async function onSubmit(e) {
    e.preventDefault();
    setError(""); setNotice(""); setBusy(true);
    try {
      const res = await fetch("/api/v1/admin/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) { setError(payload?.error?.message || "Could not create this story."); return; }
      setNotice(`Story created: /stories/${payload.data.slug}`);
      setForm({ title: "", excerpt: "", body: "", category: "learning", heroImage: "", isPublished: true });
      router.refresh();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-stack search-panel" onSubmit={onSubmit} aria-label="Add story">
      <h3 style={{ marginBottom: 0 }}>Add story</h3>
      <div className="field"><label className="form-label" htmlFor="s-title">Title</label><input id="s-title" className="input" value={form.title || ""} onChange={set("title")} required maxLength={300} /></div>
      <div className="field"><label className="form-label" htmlFor="s-excerpt">Excerpt</label><textarea id="s-excerpt" className="textarea" value={form.excerpt || ""} onChange={set("excerpt")} rows={2} maxLength={2000} /></div>
      <div className="field"><label className="form-label" htmlFor="s-body">Body (blank line = new paragraph)</label><textarea id="s-body" className="textarea" value={form.body || ""} onChange={set("body")} rows={6} required /></div>
      <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))" }}>
        <div className="field"><label className="form-label" htmlFor="s-cat">Category</label><input id="s-cat" className="input" value={form.category || ""} onChange={set("category")} /></div>
        <div className="field"><label className="form-label" htmlFor="s-hero">Hero image link (https or /uploads/…)</label><input id="s-hero" className="input" value={form.heroImage || ""} onChange={set("heroImage")} /></div>
      </div>
      <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", fontWeight: 600 }}>
        <input type="checkbox" checked={!!form.isPublished} onChange={set("isPublished")} /> Published
      </label>
      {error ? <div className="alert alert--error" role="alert" style={{ margin: 0 }}>{error}</div> : null}
      {notice ? <div className="alert alert--ok" role="status" style={{ margin: 0 }}>{notice}</div> : null}
      <div><button className="btn btn--accent" type="submit" disabled={busy}><Save size={16} aria-hidden="true" /> {busy ? "Creating…" : "Create story"}</button></div>
    </form>
  );
}

export function StoryEditor({ story }) {
  const { router, busy, setBusy, error, setError, notice, setNotice } = useBusyRouter();
  const [form, setForm] = useState({
    title: story.title || "", excerpt: story.excerpt || "", body: story.body || "",
    category: story.category || "learning", heroImage: story.heroImage || "", isPublished: Boolean(story.isPublished),
  });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value ?? "" }));

  async function onSubmit(e) {
    e.preventDefault();
    setError(""); setNotice(""); setBusy(true);
    try {
      const res = await fetch("/api/v1/admin/stories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: story.slug, ...form }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) { setError(payload?.error?.message || "Save failed."); return; }
      setNotice("Story saved.");
      router.refresh();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={onSubmit} aria-label={`Edit story ${story.title}`}>
      <div className="field"><label className="form-label" htmlFor={`st-title-${story.slug}`}>Title</label><input id={`st-title-${story.slug}`} className="input" value={form.title || ""} onChange={set("title")} required maxLength={300} /></div>
      <div className="field"><label className="form-label" htmlFor={`st-excerpt-${story.slug}`}>Excerpt</label><textarea id={`st-excerpt-${story.slug}`} className="textarea" value={form.excerpt || ""} onChange={set("excerpt")} rows={2} maxLength={2000} /></div>
      <div className="field"><label className="form-label" htmlFor={`st-body-${story.slug}`}>Body</label><textarea id={`st-body-${story.slug}`} className="textarea" value={form.body || ""} onChange={set("body")} rows={7} /></div>
      <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))" }}>
        <div className="field"><label className="form-label" htmlFor={`st-cat-${story.slug}`}>Category</label><input id={`st-cat-${story.slug}`} className="input" value={form.category || ""} onChange={set("category")} /></div>
        <div className="field"><label className="form-label" htmlFor={`st-hero-${story.slug}`}>Hero image link</label><input id={`st-hero-${story.slug}`} className="input" value={form.heroImage || ""} onChange={set("heroImage")} /></div>
      </div>
      <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", fontWeight: 600 }}>
        <input type="checkbox" checked={!!form.isPublished} onChange={set("isPublished")} /> Published
      </label>
      {error ? <div className="alert alert--error" role="alert" style={{ margin: 0 }}>{error}</div> : null}
      {notice ? <div className="alert alert--ok" role="status" style={{ margin: 0 }}>{notice}</div> : null}
      <div><button className="btn btn--accent btn--sm" type="submit" disabled={busy}><Save size={15} aria-hidden="true" /> {busy ? "Saving…" : "Save story"}</button></div>
    </form>
  );
}

export function DeleteStoryButton({ story }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function onDelete() {
    if (!window.confirm(`Delete story “${story.title}”? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/admin/stories?slug=${encodeURIComponent(story.slug)}`, { method: "DELETE" });
      if (!res.ok) { window.alert("Delete failed."); return; }
      router.refresh();
    } finally { setBusy(false); }
  }
  return (
    <button type="button" className="btn btn--ghost btn--sm" onClick={onDelete} disabled={busy} aria-label={`Delete story ${story.title}`}>
      <Trash2 size={15} aria-hidden="true" /> {busy ? "Deleting…" : "Delete"}
    </button>
  );
}

/* ---------------- countries: add / delete ---------------- */

export function AddCountryForm() {
  const { router, busy, setBusy, error, setError, notice, setNotice } = useBusyRouter();
  const [form, setForm] = useState({ name: "", capital: "", continentSlug: "africa", description: "", isPublished: true });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value ?? "" }));

  async function onSubmit(e) {
    e.preventDefault();
    setError(""); setNotice(""); setBusy(true);
    try {
      const res = await fetch("/api/v1/admin/countries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) { setError(payload?.error?.message || "Could not create this country."); return; }
      setNotice(`Created ${payload.data.name} (/countries/${payload.data.slug}). Add facts via Edit below or re-seed.`);
      setForm({ name: "", capital: "", continentSlug: "africa", description: "", isPublished: true });
      router.refresh();
    } catch {
      setError("Could not reach the server.");
    } finally { setBusy(false); }
  }

  return (
    <form className="form-stack search-panel" onSubmit={onSubmit} aria-label="Add country">
      <h3 style={{ marginBottom: 0 }}>Add country / territory</h3>
      <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))" }}>
        <div className="field"><label className="form-label" htmlFor="c-name">Name</label><input id="c-name" className="input" value={form.name || ""} onChange={set("name")} required maxLength={200} /></div>
        <div className="field"><label className="form-label" htmlFor="c-capital">Capital</label><input id="c-capital" className="input" value={form.capital || ""} onChange={set("capital")} maxLength={200} /></div>
        <div className="field">
          <label className="form-label" htmlFor="c-continent">Continent</label>
          <select id="c-continent" className="select" value={form.continentSlug || ""} onChange={set("continentSlug")}>
            {CONTINENTS.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
      </div>
      <div className="field"><label className="form-label" htmlFor="c-desc">Description</label><textarea id="c-desc" className="textarea" value={form.description || ""} onChange={set("description")} rows={3} maxLength={5000} /></div>
      <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", fontWeight: 600 }}>
        <input type="checkbox" checked={!!form.isPublished} onChange={set("isPublished")} /> Published
      </label>
      {error ? <div className="alert alert--error" role="alert" style={{ margin: 0 }}>{error}</div> : null}
      {notice ? <div className="alert alert--ok" role="status" style={{ margin: 0 }}>{notice}</div> : null}
      <div><button className="btn btn--accent" type="submit" disabled={busy}><Save size={16} aria-hidden="true" /> {busy ? "Creating…" : "Create country"}</button></div>
    </form>
  );
}

export function DeleteCountryButton({ country }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function onDelete() {
    if (!window.confirm(`Delete “${country.name}” from the directory? Its page will return 404. Media files are preserved but country-scoped content is removed. This cannot be undone (re-seed can restore dataset records).`)) return;
    setBusy(true);
    try {
      let res = await fetch(`/api/v1/admin/countries?slug=${encodeURIComponent(country.slug)}`, { method: "DELETE" });
      if (res.status === 409) {
        const payload = await res.json().catch(() => ({}));
        if (!window.confirm(`${payload?.error?.message || "This country still has related records."}\n\nDelete it and its country-scoped records anyway?`)) return;
        res = await fetch(`/api/v1/admin/countries?slug=${encodeURIComponent(country.slug)}&force=1`, { method: "DELETE" });
      }
      if (!res.ok) { window.alert("Delete failed."); return; }
      router.refresh();
    } finally { setBusy(false); }
  }
  return (
    <button type="button" className="btn btn--ghost btn--sm" onClick={onDelete} disabled={busy} aria-label={`Delete ${country.name}`}>
      <Trash2 size={15} aria-hidden="true" /> {busy ? "Deleting…" : "Delete"}
    </button>
  );
}
