export const metadata = {
  title: "Privacy Policy",
  description: "How World Explorer handles data: an administrator session cookie only, no public accounts, no advertising trackers.",
};

export default function PrivacyPage() {
  return (
    <section className="section">
      <div className="container">
        <div className="prose">
          <p className="eyebrow">Privacy</p>
          <h1 style={{ fontSize: "2.4rem" }}>Privacy Policy</h1>
          <p><em>Last updated: this deployment’s initial release. This page describes the current implementation honestly; update it alongside code changes.</em></p>

          <h2>What we collect</h2>
          <p>
            World Explorer has no public accounts, no newsletter signup form and no advertising trackers in the
            current implementation. The only cookie set by this application is an httpOnly, HMAC-signed
            administrator session cookie, issued after an administrator signs in through <a href="/admin/login">/admin/login</a>.
            It contains no personal data beyond a role flag and an expiry time.
          </p>

          <h2>Server data</h2>
          <p>
            Country, gallery, story and audit-log records are stored in the application database (SQLite via libSQL
            locally, or a Turso/libSQL database in deployment). Audit logs record administrator content actions
            (entity and timestamp) for accountability; they contain no visitor personal data.
          </p>

          <h2>External resources</h2>
          <p>
            Pages load photography from the Unsplash CDN, flags from FlagCDN, map tiles from OpenFreeMap, and the
            seed process reads public datasets (mledoze/countries and Our World in Data). Those services receive
            standard request data (such as IP address and user agent) under their own policies. External links —
            including the official-resources section — leave this site and are governed by the destination sites.
          </p>

          <h2>Your choices</h2>
          <p>
            Browsing the public site requires no account and sets no tracking cookies, so there is nothing to opt
            out of beyond ordinary browser controls. Administrators can end a session at any time with “Sign out”
            in the admin area, which clears the session cookie.
          </p>
        </div>
      </div>
    </section>
  );
}
