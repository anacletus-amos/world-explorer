import Link from "next/link";
import { Compass } from "lucide-react";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <section className="section">
      <div className="container">
        <div className="empty-state" style={{ padding: "clamp(2rem, 8vw, 5rem)" }}>
          <p className="eyebrow" style={{ justifyContent: "center" }}>404 · Not found</p>
          <h1 style={{ fontSize: "clamp(2rem, 5vw, 3.2rem)" }}>This place is not in the directory.</h1>
          <p>The page may have moved, or the country or place may be unpublished. Nothing has been guessed to fill the gap.</p>
          <p style={{ display: "flex", gap: "0.7rem", justifyContent: "center", flexWrap: "wrap", marginTop: "1.4rem" }}>
            <Link className="btn btn--accent" href="/countries"><Compass size={17} aria-hidden="true" /> Browse countries</Link>
            <Link className="btn btn--ghost" href="/">Back home</Link>
            <Link className="btn btn--ghost" href="/search">Search</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
