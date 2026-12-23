"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { History } from "lucide-react";

const KEY = "world-explorer:recent-countries";

/**
 * Privacy-conscious "recently explored" strip. Stored only in this browser's
 * localStorage (never sent to a server), capped at six countries.
 */
export default function RecentlyExplored({ countrySlug, countryName }) {
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    try {
      const raw = JSON.parse(window.localStorage.getItem(KEY) || "[]");
      const list = Array.isArray(raw) ? raw.filter((e) => e && e.slug && e.name) : [];
      const next = [{ slug: countrySlug, name: countryName }, ...list.filter((e) => e.slug !== countrySlug)].slice(0, 6);
      window.localStorage.setItem(KEY, JSON.stringify(next));
      setRecent(next.filter((e) => e.slug !== countrySlug));
    } catch {
      setRecent([]);
    }
  }, [countrySlug, countryName]);

  if (!recent.length) return null;
  return (
    <div className="recently-explored">
      <p className="eyebrow"><History size={14} aria-hidden="true" /> Recently explored</p>
      <div className="chip-row" style={{ marginTop: "0.6rem" }}>
        {recent.map((e) => (
          <Link key={e.slug} className="chip" href={`/countries/${e.slug}`}>{e.name}</Link>
        ))}
      </div>
    </div>
  );
}
