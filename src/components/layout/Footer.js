import Link from "next/link";
import { ExternalLink, Globe } from "lucide-react";
import { CONTINENTS } from "@/lib/continents.js";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/" className="brand" style={{ color: "#fff" }} aria-label="World Explorer — home">
              <span className="brand__mark" aria-hidden="true"><Globe size={24} /></span>
              <span className="brand__text">
                <span className="brand__name">World Explorer</span>
                <span className="brand__tag" style={{ color: "#8fa5a0" }}>Discover the planet</span>
              </span>
            </Link>
            <p style={{ marginTop: "1rem" }}>
              An international platform for tourism, geography, culture, history and learning —
              built to help you explore countries, peoples and heritage responsibly and with curiosity.
            </p>
          </div>

          <nav aria-label="Explore">
            <h3>Explore</h3>
            <ul>
              <li><Link href="/explore">Explore the world</Link></li>
              <li><Link href="/countries">Countries</Link></li>
              <li><Link href="/destinations">Destinations</Link></li>
              <li><Link href="/gallery">Global Gallery</Link></li>
              <li><Link href="/travel-guide">Travel Guide</Link></li>
            </ul>
          </nav>

          <nav aria-label="Culture and learning">
            <h3>Culture &amp; Learning</h3>
            <ul>
              <li><Link href="/cultures">Cultures &amp; People</Link></li>
              <li><Link href="/history">History &amp; Heritage</Link></li>
              <li><Link href="/food">Food &amp; Cuisine</Link></li>
              <li><Link href="/stories">Stories &amp; Learning</Link></li>
              <li><Link href="/search">Search</Link></li>
            </ul>
          </nav>

          <nav aria-label="Travel resources">
            <h3>Travel resources</h3>
            <ul>
              <li><Link href="/tourism-resources">Official tourism boards</Link></li>
              <li>
                <a href="https://www.unwto.org" target="_blank" rel="noopener noreferrer">
                  UN Tourism <ExternalLink size={12} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="https://whc.unesco.org" target="_blank" rel="noopener noreferrer">
                  UNESCO World Heritage <ExternalLink size={12} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="https://www.iucn.org" target="_blank" rel="noopener noreferrer">
                  IUCN <ExternalLink size={12} aria-hidden="true" />
                </a>
              </li>
              <li><Link href="/travel-guide">Travel Guide</Link></li>
            </ul>
          </nav>

          <nav aria-label="Continents">
            <h3>Continents</h3>
            <ul>
              {CONTINENTS.map((c) => (
                <li key={c.slug}><Link href={`/countries?continent=${c.slug}`}>{c.name}</Link></li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="footer-bottom">
          <span>© {year} World Explorer. All rights reserved.</span>
          <span style={{ display: "flex", gap: "1.4rem", flexWrap: "wrap" }}>
            <Link href="/about">About</Link>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Use</Link>
            <Link href="/admin/login">Login</Link>
            <a href="#main-content">Back to top</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
