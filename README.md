# World Explorer V2

A premium international tourism, geography, culture, history and learning platform —
built with **Next.js (JavaScript only), React, Node.js and SQLite/libSQL**.

> The original project at `D:\World_Exploler` was a scaffold (manifests and policy docs only:
> no frontend code, API, database, data or media). V2 is built fresh on that project's
> mandated stack and rules, with the Express/Vite split replaced by one Next.js full-stack
> application. See `MIGRATION.md` for the audit and change history.

## Quick start

```bash
npm install
cp .env.example .env.local   # then fill in values (see below)
npm run seed                 # countries, media and stories
npm run seed:tourism         # verified official tourism links
npm run dev                  # http://localhost:3000
```

Production:

```bash
npm run build
npm start
```

> The "Compiling…" / "Rendering…" overlays are Next.js **development-mode** indicators.
> They never appear in a production build. Public pages are prerendered or ISR-cached in
> production; see `npm run verify:routes`.

## Environment

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | `file:data/world-explorer.db` locally; `libsql://…` for Turso |
| `DATABASE_AUTH_TOKEN` | Turso auth token (empty locally) |
| `ADMIN_PASSWORD_HASH_B64` | base64 bcrypt admin hash for env files (raw `$2b$…` hashes are corrupted by env `$`-expansion) — generate with `npm run hash-password`; seed a DB admin via `scripts/create-admin.mjs` |
| `SESSION_SECRET` | long random string signing the admin session cookie (required in production) |
| `NEXT_PUBLIC_SITE_URL` | canonical base URL for metadata/sitemap |

There is **no public registration**. The administrator signs in at `/admin/login` with
email + password. Sessions are HMAC-signed, httpOnly, SameSite=Lax cookies with a 12-hour
lifetime; login attempts are rate-limited per IP; admin mutations check the request origin.

## Architecture

```
src/
  app/                 App Router pages, country routes, admin, /api/v1 Route Handlers
  components/
    layout/            Header, Footer
    hero/              Server-rendered editorial hero (single image, no slider controls)
    country/           Country nav, footer, section template, place detail, facts
    cards/ carousel/   Card system and accessible horizontal carousel
    gallery/           Gallery grid + keyboard lightbox
    map/               Lazy MapLibre map with accessible location list
    admin/             Login, dashboard controls, media and content suites
    sections/ ui/
  lib/
    db/                libSQL client, versioned migrations, query layer
    auth.js            bcrypt verification + signed session cookie + role permissions
    api.js             JSON/error helpers, validation, same-origin guard
    country-sections.js  Country page taxonomy (routes, media categories, place types)
    placements.js      Media placement taxonomy + automatic placement rules
    tourism-resources.js Verified official tourism links
    content-admin.js   Server-side validation for CMS mutations
    seo.js             Schema.org breadcrumb/place JSON-LD
    ...
scripts/               seed, tourism seed, link verification, DB verification, smoke tests
tests/                 node --test unit and temp-database integration tests
data/                  SQLite database and device uploads (not committed)
```

Rendering: Server Components for all data pages. Client Components are limited to the
interactive carousel, gallery lightbox, search bar, map, marquee and admin forms. The hero
is a server component; MapLibre is lazy-loaded only on pages that show a map.

## Country architecture

Every country has its own page set under `/countries/[country-slug]`:

| Section | Route |
|---|---|
| Overview | `/countries/[slug]` |
| Destinations | `/countries/[slug]/destinations` (+ `/[destination]`) |
| Cities | `/countries/[slug]/cities` (+ `/[city]`) |
| Culture | `/countries/[slug]/culture` |
| History | `/countries/[slug]/history` |
| Attractions | `/countries/[slug]/attractions` (+ `/[attraction]`) |
| Wildlife | `/countries/[slug]/wildlife` |
| Nature | `/countries/[slug]/nature` |
| Food | `/countries/[slug]/food` |
| Gallery | `/countries/[slug]/gallery` |
| Travel guide | `/countries/[slug]/travel-guide` |

The shared template (`components/country/CountrySectionPage.js`) queries country-specific
facts, media placements, places, stories and official resources. When no sourced content
exists for a section, the page says so honestly rather than generating filler. The capital
city always has a city page derived from the recorded capital.

## Media, placements and galleries

A media asset is stored **once**. `media_placements` records every place it is used:

- `placement_location` (country hero, wildlife, country gallery, global gallery…)
- `page_route` and `section_identifier` (the exact page and section)
- `image_role`, `display_order`, `is_global`, `is_published`
- optional `country_slug` and `place_id`

The Global Gallery reads placements with `is_global = 1`; a country gallery reads
placements assigned to that country. Uploading/creating an image automatically creates its
default global and country placements from its category, and the admin can add, edit,
unpublish or remove placements without duplicating the file. Deleting an image checks its
usage first and requires explicit confirmation when placements still reference it.

## Database

One libSQL/SQLite database: `data/world-explorer.db` locally, Turso (`libsql://`) in
deployment — same driver, same SQL. Versioned migrations live in
`src/lib/db/schema-sql.js`; applied versions are recorded in `schema_migrations` and each
migration runs in a write transaction after a pre-flight verification.

Core tables: `countries`, `continents`, `media`, `media_placements`, `places`,
`country_sections`, `tourism_resources`, `stories`, `users`, `roles`, `audit_logs`,
`site_settings`, `schema_migrations`.

Useful checks:

```bash
npm run verify:db        # migration state, tables and record counts
npm run verify:tourism   # live HTTP check of every official tourism URL
```

## Data honesty rules

- Country facts come from the public mledoze/countries dataset; population from Our World
  in Data (UN WPP-based).
- Descriptions are composed only from recorded fields.
- Photography attribution is never invented: photographer/licence/source are displayed only
  when recorded. The UI says when they are missing.
- Official tourism links are added only after verification, with a verification date; a
  country without one shows an honest fallback.
- World Explorer is independent: listing a tourism board is a reference, not a partnership
  or endorsement.

## API (`/api/v1`)

| Endpoint | Description |
|---|---|
| `GET /countries?q&continent&tag&sort&page&limit` | paginated country search/filter |
| `GET /countries/[slug]` | single country |
| `GET /continents` | continents with live record/sovereign counts |
| `GET /destinations` | countries ordered by population |
| `GET /attractions` · `/cultures` · `/heritage` · `/food` · `/wildlife` | editorial-theme collections |
| `GET /gallery` · `/media` | gallery/media library |
| `GET /stories` · `/stories/[slug]` | learning stories |
| `GET /search?q=` | grouped search |
| `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` | administrator auth |
| `GET /admin/stats` | admin statistics + audit log |
| `GET/POST/PATCH/DELETE /admin/countries` | country management (safe delete with usage check) |
| `GET/POST/PATCH/DELETE /admin/media` | media management (usage-aware delete) |
| `POST /admin/media/upload` | device upload (signature-checked, ≤5 MB) |
| `GET/POST/PATCH/DELETE /admin/placements` | image placement management |
| `GET/POST/PATCH/DELETE /admin/country-content` | country section content |
| `GET/POST/PATCH/DELETE /admin/places` | destinations, cities, attractions |
| `GET/POST/PATCH/DELETE /admin/tourism` | official tourism resources |
| `GET/POST/PATCH/DELETE /admin/stories` | story management |

All admin endpoints require a signed administrator session and enforce role permissions on
the server.

## Tests and verification

```bash
npm test                 # node --test: helpers, auth, DB layer, content/placements/tourism
npm run build            # production build (JS only)
npm run verify:routes    # smoke-test every important route on a running production server
npm run audit:viewport   # headless-Chrome horizontal-overflow audit at 360–1920px
```

`verify:routes` expects a production server (for example `npx next start -p 3100`) and checks
status codes, timing and ISR cache headers for public pages, API endpoints, admin redirects,
404s and uploads.

## Known limitations

- Photography credits for seeded images remain unrecorded (the UI says so); administrators
  can complete them in the media library.
- Country editorial sections are empty until sourced content is entered in the admin;
  nothing is generated to fill them.
- Official tourism links cover the subset of countries that passed verification (see
  `/tourism-resources`); other countries show a fallback.
- Login throttling is in-memory per process (single-instance assumption).
- Site settings are prepared in the database but not yet exposed in the admin UI.
- Drizzle ORM is not used; the schema is explicit versioned SQL on the libSQL engine.
