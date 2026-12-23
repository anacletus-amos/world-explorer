"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { COUNTRY_SECTIONS } from "@/lib/country-sections.js";

/**
 * Country-level navigation. A single horizontally scrollable row keeps all
 * eleven sections reachable on mobile without a hidden menu; desktop shows
 * the full set with a clear active state and `aria-current`. The active item
 * is scrolled into view when the section changes.
 */
export default function CountryNav({ countrySlug, countryName }) {
  const pathname = usePathname() || "";
  const activeRef = useRef(null);
  const base = `/countries/${countrySlug}`;
  const items = [
    { slug: "overview", label: "Overview", href: base },
    ...COUNTRY_SECTIONS.map((s) => ({ slug: s.slug, label: s.label, href: `${base}/${s.slug}` })),
  ];

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    activeRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", inline: "center", block: "nearest" });
  }, [pathname]);

  return (
    <nav className="country-nav" aria-label={`${countryName} sections`}>
      <div className="container">
        <ul className="country-nav__list">
          {items.map((item) => {
            const active = item.slug === "overview"
              ? pathname === base
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <li key={item.slug}>
                <Link
                  href={item.href}
                  ref={active ? activeRef : undefined}
                  className={`country-nav__link${active ? " is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
