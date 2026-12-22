# World Explorer V2

A premium international tourism, geography, culture, history and learning platform â€”
built with **Next.js (JavaScript only), React, Node.js and SQLite/libSQL**.

> The original project at `D:\World_Exploler` was a scaffold (manifests and policy docs only:
> no frontend code, API, database, data or media). V2 is built fresh in this workspace on the
> original's mandated stack and rules, with the Express/Vite split replaced by a single
> Next.js full-stack application as specified for V2. See `MIGRATION.md` for the full audit.

## Quick start

```bash
npm install
cp .env.example .env.local   # then fill in values (see below)
npm run seed                 # imports the country dataset into data/world-explorer.db
npm run dev                  # http://localhost:3000
```

Production:

```bash
npm run build
npm start
```

## Environment

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | `file:data/world-explorer.db` locally; `libsql://â€¦` for Turso |
| `DATABASE_AUTH_TOKEN` | Turso auth token (empty locally) |
| `ADMIN_PASSWORD_HASH_B64` | base64 bcrypt admin hash for env files (raw `$2b$…` hashes are corrupted by env `$`-expansion) — generate with `npm run hash-password`; seed DB admin via `scripts/create-admin.mjs` |
| `SESSION_SECRET` | long random string signing the admin session cookie (required in production) |
| `NEXT_PUBLIC_SITE_URL` | canonical base URL for metadata/sitemap |

There is **no public registration**. The administrator signs in at `/admin/login` with email + password.
The dashboard (`/admin`) manages media assets, stories and countries, shows the admin profile from the
`users` table, and keeps an audit log. Device uploads are stored in `data/uploads/` and served by the
`/uploads/[filename]` route (public/ files added after a production start would 404).

## Architecture

```
src/
  app/               App Router pages + /api/v1 Route Handlers (layout, globals.css, sitemap, robots)
  components/        layout (Header/Footer), hero, cards, carousel, gallery, maps, search, sections, admin, ui
  lib/
    db/              libSQL client, versioned SQL schema, query layer (search/filter/pagination, admin writes)
    auth.js          bcrypt env-hash verification + HMAC-signed admin session cookie
    api.js           JSON/error helpers and validators
    theme-route.js   shared handler for editorial theme collections
    continents.js    seven-continent taxonomy + source-region mapping
    images.js        curated Unsplash CDN photography + FlagCDN flags (attribution honestly null until verified)
    stories-data.js  authored learning stories (seed source)
    format.js        slug/number/pagination helpers
scripts/seed.mjs     imports mledoze/countries dataset + Our World in Data population, tags, media, stories
tests/               node --test unit/integration tests for lib + database layer
```

Rendering: Server Components for data pages; Client Components only for the hero slideshow,
carousel, gallery lightbox, map, search bar, marquee and admin forms. The map is lazy-loaded
(`ssr: false`) so MapLibre never ships in the initial bundle of text pages.

### Database

One libSQL/SQLite database: `data/world-explorer.db` locally, Turso (`libsql://`) in deployment â€”
same driver (`@libsql/client`), same SQL. Tables: `continents`, `countries`, `media`, `stories`,
`audit_logs`, with indexes on continent/name/category/country. Schema is idempotent SQL in
`src/lib/db/schema-sql.js`, applied on first use and by the seed script. (Drizzle was declared by
the original scaffold but had no schema or code; V2 keeps the libSQL engine with explicit SQL and
documents a drizzle-kit migration path in `MIGRATION.md`.)

### Data honesty rules

- Country facts come from the public mledoze/countries dataset fetched live by the seed script;
  population comes from the Our World in Data population dataset (UN WPP-based)
- Descriptions are composed only from recorded fields.
- Photography: no photographer/licence/attribution is ever invented. Media records ship with those
  fields `null` and the UI states â€œPhotographer not recorded in the media library.â€
- No official-partnership claims: the resources marquee uses text badges linking to public homepages.

## API (`/api/v1`)

| Endpoint | Description |
|---|---|
| `GET /countries?q&continent&tag&sort&page&limit` | paginated country search/filter |
| `GET /countries/[slug]` | single country |
| `GET /continents` | continents with live record/sovereign counts |
| `GET /destinations` | countries ordered by population |
| `GET /attractions` Â· `/cultures` Â· `/heritage` Â· `/food` Â· `/wildlife` | editorial-theme country collections (tag returned in `meta`) |
| `GET /gallery` Â· `/media` | media library (`category`, `country`, pagination) |
| `GET /stories` Â· `/stories/[slug]` | learning stories |
| `GET /search?q=` | grouped search across countries/stories/media |
| `POST /auth/login` Â· `POST /auth/logout` Â· `GET /auth/me` | single-admin auth (bcrypt env hash, signed cookie, login rate-limited in memory) |
| `GET /admin/stats` | admin only (statistics + recent audit log) |
| `GET/POST/PATCH/DELETE /admin/countries` | admin country management; every mutation audit-logged |
| `GET/POST/PATCH/DELETE /admin/media` | asset management (link-based add/edit/delete with validation) |
| `POST /admin/media/upload` | device upload (≤5 MB) → stored in `data/uploads/`, served at `/uploads/…`; assets auto-place into Gallery + country page (+ Wildlife section) |
| `GET/POST/PATCH/DELETE /admin/stories` | story management incl. publish/unpublish |

## Tests

```bash
npm test        # node --test tests/  (formatting, continent mapping, auth tokens, temp-DB integration)
npm run build   # production build
```

## Known limitations

See `MIGRATION.md` Â§ Known limitations.

