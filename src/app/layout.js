import Header from "@/components/layout/Header.js";
import Footer from "@/components/layout/Footer.js";
import { siteUrl } from "@/lib/format.js";
import "./globals.css";

export const metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "World Explorer — Tourism, Geography, Culture & Heritage",
    template: "%s | World Explorer",
  },
  description:
    "Explore countries, continents, cultures, history, food and natural wonders with World Explorer — a global discovery and learning platform.",
  openGraph: {
    title: "World Explorer — Discover the planet",
    description:
      "Countries, cultures, heritage, food, wildlife and photography from around the world.",
    type: "website",
    siteName: "World Explorer",
  },
  twitter: {
    card: "summary_large_image",
    title: "World Explorer — Discover the planet",
    description:
      "Countries, cultures, heritage, food, wildlife and photography from around the world.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <Header />
        <main id="main-content">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
