"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Save } from "lucide-react";

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  }
  return (
    <button type="button" className="btn btn--ghost btn--sm" onClick={signOut} disabled={busy}>
      <LogOut size={16} aria-hidden="true" /> {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}

export function CountryEditor({ country }) {
  const router = useRouter();
  const [capital, setCapital] = useState(country.capital || "");
  const [description, setDescription] = useState(country.description || "");
  const [isPublished, setIsPublished] = useState(Boolean(country.isPublished));
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setStatus("");
    setBusy(true);
    try {
      const res = await fetch("/api/v1/admin/countries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: country.slug, capital, description, isPublished }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(payload?.error?.message || "Save failed.");
        return;
      }
      setStatus("Saved.");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={onSubmit} aria-label={`Edit ${country.name}`}>
      <div>
        <label className="form-label" htmlFor={`capital-${country.slug}`}>Capital</label>
        <input id={`capital-${country.slug}`} className="input" value={capital} onChange={(e) => setCapital(e.target.value)} maxLength={200} />
      </div>
      <div>
        <label className="form-label" htmlFor={`desc-${country.slug}`}>Description</label>
        <textarea id={`desc-${country.slug}`} className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={5000} rows={4} />
      </div>
      <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", fontWeight: 600 }}>
        <input type="checkbox" checked={!!isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
        Published (visible on the public site)
      </label>
      {error ? <div className="alert alert--error" role="alert" style={{ margin: 0 }}>{error}</div> : null}
      {status ? <div className="alert alert--ok" role="status" style={{ margin: 0 }}>{status}</div> : null}
      <div>
        <button className="btn btn--accent btn--sm" type="submit" disabled={busy}>
          <Save size={15} aria-hidden="true" /> {busy ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
