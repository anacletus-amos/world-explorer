"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Compass, Globe, Menu, Search, X } from "lucide-react";
import { CONTINENTS } from "@/lib/continents.js";

const DISCOVER_LINKS = [
  { href: "/destinations", label: "Destinations", hint: "Places to inspire your next journey" },
  { href: "/cultures", label: "Cultures & People", hint: "Communities, crafts and living traditions" },
  { href: "/history", label: "History & Heritage", hint: "Civilisations, monuments and memory" },
  { href: "/food", label: "Food & Cuisine", hint: "Markets, ingredients and food cultures" },
  { href: "/stories", label: "Stories & Learning", hint: "Geography and culture explained" },
  { href: "/gallery", label: "Global Gallery", hint: "Photography from around the world" },
];

const ALL_MOBILE_LINKS = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  ...DISCOVER_LINKS.slice(0, 1),
  { href: "/countries", label: "Countries" },
  ...DISCOVER_LINKS.slice(1),
  { href: "/travel-guide", label: "Travel Guide" },
  { href: "/about", label: "About" },
];

function isActive(pathname, href) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Header() {
  const pathname = usePathname() || "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="topbar">
        <div className="container topbar__inner">
          <span className="topbar__tagline">Tourism · Geography · Culture · Heritage · Learning</span>
          <nav className="topbar__links" aria-label="Utility">
            <Link href="/travel-guide">Travel Guide</Link>
            <Link href="/about">About</Link>
          </nav>
        </div>
      </div>

      <div className="container header__inner">
        <Link href="/" className="brand" aria-label="World Explorer — home">
          <span className="brand__mark" aria-hidden="true"><Globe size={24} /></span>
          <span className="brand__text">
            <span className="brand__name">World Explorer</span>
            <span className="brand__tag">Discover the planet</span>
          </span>
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          <ul>
            <li className="nav-item">
              <Link className={`nav-link${isActive(pathname, "/") ? " is-active" : ""}`} href="/">Home</Link>
            </li>
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link${isActive(pathname, "/explore") || isActive(pathname, "/countries") ? " is-active" : ""}`}
                aria-expanded={exploreOpen}
                aria-controls="explore-menu"
                onClick={() => { setExploreOpen((v) => !v); setDiscoverOpen(false); }}
              >
                Explore <ChevronDown size={15} aria-hidden="true" />
              </button>
              <div id="explore-menu" className={`nav-dropdown${exploreOpen ? " is-open" : ""}`}>
                <Link href="/explore">Explore the world <small>Continents, map & highlights</small></Link>
                <Link href="/countries">All countries <small>Browse the full directory</small></Link>
                {CONTINENTS.map((c) => (
                  <Link key={c.slug} href={`/countries?continent=${c.slug}`}>{c.name} <small>Countries on World Explorer</small></Link>
                ))}
              </div>
            </li>
            <li className="nav-item">
              <Link className={`nav-link${isActive(pathname, "/countries") ? " is-active" : ""}`} href="/countries">Countries</Link>
            </li>
            <li className="nav-item">
              <Link className={`nav-link${isActive(pathname, "/destinations") ? " is-active" : ""}`} href="/destinations">Destinations</Link>
            </li>
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link${DISCOVER_LINKS.some((l) => isActive(pathname, l.href)) ? " is-active" : ""}`}
                aria-expanded={discoverOpen}
                aria-controls="discover-menu"
                onClick={() => { setDiscoverOpen((v) => !v); setExploreOpen(false); }}
              >
                Discover <ChevronDown size={15} aria-hidden="true" />
              </button>
              <div id="discover-menu" className={`nav-dropdown${discoverOpen ? " is-open" : ""}`}>
                {DISCOVER_LINKS.map((l) => (
                  <Link key={l.href} href={l.href} onClick={() => setDiscoverOpen(false)}>{l.label} <small>{l.hint}</small></Link>
                ))}
                <Link href="/travel-guide">Travel Guide <small>Plan with context, travel well</small></Link>
              </div>
            </li>
            <li className="nav-item">
              <Link className={`nav-link${isActive(pathname, "/stories") ? " is-active" : ""}`} href="/stories">Stories</Link>
            </li>
            <li className="nav-item">
              <Link className={`nav-link${isActive(pathname, "/gallery") ? " is-active" : ""}`} href="/gallery">Gallery</Link>
            </li>
            <li className="nav-item">
              <Link className={`nav-link${isActive(pathname, "/about") ? " is-active" : ""}`} href="/about">About</Link>
            </li>
          </ul>
        </nav>

        <div className="header-actions">
          <Link href="/search" className="btn btn--ghost btn--icon" aria-label="Search World Explorer">
            <Search size={20} />
          </Link>
          <button
            type="button"
            className="btn btn--ghost btn--icon mobile-toggle"
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      <div id="mobile-menu" className={`mobile-menu${mobileOpen ? " is-open" : ""}`}>
        <div className="container">
          <div className="mobile-search">
            <form action="/search" method="get" role="search" style={{ display: "flex", gap: "0.6rem" }}>
              <label className="form-label" htmlFor="mobile-search" style={{ position: "absolute", left: "-9999px" }}>Search</label>
              <input className="input" id="mobile-search" name="q" type="search" placeholder="Search countries, stories, gallery…" />
              <button className="btn btn--accent" type="submit"><Search size={18} aria-hidden="true" /> Search</button>
            </form>
          </div>
          <nav aria-label="Mobile navigation">
            <ul>
              {ALL_MOBILE_LINKS.map((l) => (
                <li key={l.href + l.label}>
                  <Link href={l.href} onClick={() => setMobileOpen(false)}>{l.label}<Compass size={16} aria-hidden="true" /></Link>
                </li>
              ))}

            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}
