"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";

export default function ErrorBoundary({ error, reset }) {
  return (
    <section className="section">
      <div className="container">
        <div className="empty-state" style={{ padding: "clamp(2rem, 8vw, 5rem)" }} role="alert">
          <p className="eyebrow" style={{ justifyContent: "center" }}>Something went wrong</p>
          <h1 style={{ fontSize: "clamp(2rem, 5vw, 3rem)" }}>This page could not be rendered.</h1>
          <p>The rest of the site is still available. You can retry this page or continue browsing.</p>
          {error?.digest ? <p className="muted-note">Reference: {error.digest}</p> : null}
          <p style={{ display: "flex", gap: "0.7rem", justifyContent: "center", flexWrap: "wrap", marginTop: "1.4rem" }}>
            <button type="button" className="btn btn--accent" onClick={() => reset()}>
              <RotateCcw size={16} aria-hidden="true" /> Try again
            </button>
            <Link className="btn btn--ghost" href="/">Back home</Link>
            <Link className="btn btn--ghost" href="/countries">Browse countries</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
