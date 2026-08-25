# OMA Oto Aksesuar — Website + Dashboard Design

**Date:** 2026-08-23
**Status:** Approved (architecture forks), pending spec review

## 1. Purpose

A public, SEO-first marketing and catalog site for a real car-accessories shop in
Aydınlar Mah., Şehitkamil, Gaziantep, plus a private dashboard where the shop
owner — a non-technical single user — manages products, categories, colors and
images without developer help.

A separate, header-less QR-reachable catalog for `özel kılıf` (custom seat
covers) lets a walk-in customer browse on their phone, preview color
combinations on an interactive configurator, and order over WhatsApp.

### Success criteria

1. Every public page is indexable, has correct `hreflang`, and appears in
   `sitemap.xml`.
2. The owner can add a product in all three languages, upload images, and see it
   live within seconds — without touching code or the Supabase console.
3. Scanning the QR code opens the `özel kılıf` catalog in under 2 seconds on
   mobile data.
4. A customer can pick a color per zone and send a WhatsApp order containing the
   SKU and their chosen colors.
5. Hundreds of products stay usable: search, category filter and pagination work
   on both the public catalog and the dashboard from day one.

### Non-goals (explicitly out of scope)

- No online payments, cart, or checkout. Ordering happens over WhatsApp.
- No inventory or stock tracking.
- No multi-user roles, staff accounts, or permissions system.
- No embedded map iframe (a link to Google Maps only).
- No opening hours anywhere — the site says "contact us to confirm" instead.
- No blog or CMS beyond the product catalog.

## 2. Shop facts (single source of truth)

These live in one config module, `src/config/shop.ts`, and are imported
everywhere. Nothing below is hardcoded in a component.

| Field | Value |
|---|---|
| Name | OMA Oto Aksesuar |
| Address | Aydınlar Mah., 03073 Nolu Cad. No:17H, Şehitkamil / Gaziantep |
| Phone / WhatsApp | +90 534 364 12 80 |
| WhatsApp link | `https://wa.me/905343641280` |
| Tel link | `tel:+905343641280` |
| Facebook | https://www.facebook.com/p/OMA-oto-aksesuar-لزينة-واكسسوار-السيارات-OMA-100063541012561/ |
| TikTok | https://www.tiktok.com/@omaotoaksesuar |
| Opening hours | **Unknown — never invent.** UI shows a localized "contact us to confirm our hours" string. |

## 3. Stack and environment

- **Next.js (App Router) + TypeScript + Tailwind CSS**
- **next-intl** for three locales with real URL segments
- **Supabase** — Postgres, Auth, Storage
- **Vercel** for hosting (later); domain added later
- **Node:** pinned to the current LTS via `.nvmrc` and `engines` in
  `package.json`. Homebrew installed Node 26 (Current, not LTS) on this machine;
  Vercel runs LTS. We pin so local and production agree. If Node 26 causes
  friction during scaffold, install `node@24` alongside and point the project at
  it.

### Domain independence

No absolute URL is ever hardcoded. A single helper resolves the site origin:

1. `NEXT_PUBLIC_SITE_URL` if set,
2. else `https://${VERCEL_URL}` (Vercel injects this per deployment),
3. else `http://localhost:3000`.

`sitemap.ts`, `robots.ts`, canonical tags, `hreflang` and JSON-LD all read from
that helper, so attaching a real domain later is one environment variable and a
redeploy.

## 4. Internationalization and routing

Three locales, each on its own URL prefix, server-rendered — not a client-side
toggle:

- `/ar` — **default**, `dir="rtl"`
- `/tr` — `dir="ltr"`
- `/en` — `dir="ltr"`

`<html lang>` and `dir` are set per request in the locale layout. Tailwind's
logical properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `text-start`, `text-end`)
are used throughout instead of left/right, so RTL works without a mirrored
stylesheet.

### Localized pathnames

Slugs are localized per locale via next-intl's `pathnames` map, kept in one file
so they can be changed later without touching components. Latin script is used
for all three (including Arabic) so links stay clean when pasted into WhatsApp —
Arabic-script slugs percent-encode into unreadable strings, which matters for a
business that shares links over chat.

| Page | ar | tr | en |
|---|---|---|---|
| Home | `/ar` | `/tr` | `/en` |
| Catalog | `/ar/montajat` | `/tr/urunler` | `/en/products` |
| Product | `/ar/montajat/[sku]` | `/tr/urunler/[sku]` | `/en/products/[sku]` |
| About | `/ar/man-nahnu` | `/tr/hakkimizda` | `/en/about` |
| Contact | `/ar/tawasol` | `/tr/iletisim` | `/en/contact` |
| Seat-cover catalog | `/ar/kilif` | `/tr/kilif` | `/en/kilif` |

Products are addressed by **SKU**, not by a numeric id or a translated name.
One canonical identifier across all three languages keeps URLs stable when the
owner edits a product name, and the SKU is the same string the customer sees in
the shop and sends over WhatsApp.

### Two root layouts

The dashboard must not be under a locale prefix and must not be translated by
next-intl. Route groups give two independent root layouts:

```
app/
  (public)/[locale]/       → <html lang dir>, site fonts, next-intl provider
    (site)/                → Header + Footer wrapper
      page.tsx                      home
      [catalog, product, about, contact]
    (standalone)/kilif/    → minimal layout, no header/nav (QR target)
  (admin)/dashboard/       → its own <html>, own ar/tr dictionary, noindex
  sitemap.ts
  robots.ts
```

Middleware runs next-intl's locale negotiation but **excludes** `/dashboard`,
`/api`, `/_next` and static files from the matcher.

## 5. Data model

### Design rationale

A central `colors` table holds each color once (name in three languages plus
hex). Products reference color **ids** inside a flexible `configurator_zones`
JSONB column. This was the approved hybrid: renaming a color or fixing its hex
is a single-row edit rather than a rewrite of hundreds of product rows, while
the zone structure stays schema-free until the configurator's shape settles.

### Tables

**`categories`** — `id`, `slug` (unique), `sku_prefix` (unique, e.g. `KLF`),
`name_ar/tr/en`, `sort_order`, `is_visible`, `created_at`.

**`colors`** — `id`, `hex`, `name_ar/tr/en`, `sort_order`, `is_active`,
`created_at`.

**`products`** — `id`, `sku` (unique), `category_id` (FK, `on delete restrict`),
`price` `numeric(10,2)` **nullable**, `name_ar/tr/en` (required),
`description_ar/tr/en` (nullable), `is_visible`, `is_kilif`,
`configurator_zones` (jsonb, nullable), `created_at`, `updated_at`.

`is_kilif` marks a product as belonging to the QR seat-cover catalog. It is kept
separate from `category_id` deliberately: category drives the SKU prefix and the
public catalog grid, while `is_kilif` drives inclusion in the standalone QR page,
and the owner may later want seat covers spread across more than one category.

**`product_images`** — `id`, `product_id` (FK, `on delete cascade`), `url`,
`sort_order`, `created_at`.

**`category_counters`** — `category_id` (PK), `last_number`. Backs SKU
generation.

### Indexes

Sized for hundreds of products and the required search/filter/paginate paths:

- `products(category_id)`, `products(is_visible)`
- `products(is_kilif) where is_kilif` — partial, keeps the QR query tiny
- `products(created_at desc)` — the default catalog and dashboard ordering
- GIN trigram index over `name_ar || name_tr || name_en || sku`
- `product_images(product_id, sort_order)`

**Search uses `pg_trgm`, not `tsvector`.** Postgres full-text search needs a
language configuration per language; there is no built-in Arabic or Turkish
configuration, so `to_tsvector('simple')` would only match whole words and would
break on Arabic morphology. Trigram substring matching handles Arabic, Turkish
and SKU fragments uniformly, which is what a shop owner typing half a word
actually needs.

### SKU generation — `OMA-KLF-0123`

Format: `OMA-` + category `sku_prefix` + `-` + zero-padded sequence, with an
independent counter per category.

Generation happens in a **Postgres `BEFORE INSERT` trigger**, not in application
code. The trigger increments the per-category counter with an atomic
`INSERT … ON CONFLICT DO UPDATE … RETURNING`, so two products created at the
same moment can never receive the same SKU. A client-side `SELECT max(...) + 1`
would race. The owner never sees or types a SKU field.

### Row Level Security

RLS is the real security boundary; the middleware only improves the UX.

- `anon` may `SELECT` only rows where `is_visible` is true (and their images,
  visible categories, active colors).
- `authenticated` has full read/write on everything.
- Storage bucket `product-images`: public read, authenticated write.

Because any authenticated user gets full write access, **public sign-ups must be
disabled in the Supabase Auth settings** and the single owner account created
manually. This is a required manual step, listed in §10.

## 6. SEO

SEO is the top priority of this project and is built in from the first commit,
not retrofitted.

- **Per-page `generateMetadata`** with locale-specific title, description,
  canonical URL and Open Graph tags.
- **hreflang** via `alternates.languages` on every page: `ar`, `tr`, `en`, and
  `x-default` pointing at the Arabic version.
- **`app/sitemap.ts`** — generated at request time from the database: every
  static page × 3 locales, plus every visible product × 3 locales, each entry
  carrying its `alternates.languages` block.
- **`app/robots.ts`** — allows crawling, disallows `/dashboard`, links the
  sitemap.
- **JSON-LD structured data:**
  - `AutoPartsStore` (a schema.org subtype of `LocalBusiness`, more precise than
    `LocalBusiness` itself) on the home and contact pages, carrying name,
    address, phone and social profile links. **No `openingHours` property** —
    hours are unknown, and emitting invented hours would be both a lie to
    customers and a structured-data violation.
  - `Product` on each product page. The `offers` block is emitted **only when
    `price` is not null**; a `Product` with an empty price is invalid markup.
  - `BreadcrumbList` on catalog and product pages.
- **`/dashboard` is `noindex, nofollow`** at the layout level.
- Images use `next/image` with explicit dimensions and localized `alt` text
  drawn from the product name, so layout shift stays near zero.

## 7. Public site

**Header** — logo, navigation, language switcher that preserves the current page
(next-intl's localized-pathname-aware `Link`, so switching language on a product
page lands on the same product, not the home page).

**Home** — hero over the brand's red/black identity; short "about the shop"
section; category grid pulled live from `categories`; a contact strip.

**Catalog** — search box, category filter, pagination. All three are driven by
**URL search params** (`?q=&cat=&page=`), read server-side. This keeps every
filtered view shareable, back-button-correct, and crawlable — a client-state
filter would be invisible to Google. Page size 24.

**Product page** — image gallery, name and description in the active locale,
category, SKU, price *only if set*, and a WhatsApp button pre-filled with the
product name and SKU.

**Contact** — WhatsApp button (`wa.me`), call button (`tel:`), social links, and
the "contact us to confirm our hours" line.

**Location** — the address as text with a button opening Google Maps in a new
tab. No iframe, as requested — which also avoids Google's tracking cookies and a
large third-party embed on mobile.

## 8. Dashboard

Bilingual, **Arabic + Turkish** with a switcher, stored in a cookie. Independent
of the public site's three locales and of next-intl's routing.

The guiding constraint is that the user is not technical. That shapes concrete
choices: no JSON is ever shown, no ids are ever typed, destructive actions
confirm with the product's name rather than "are you sure?", and every form
saves with one obvious button.

- `/dashboard/login` — email + password.
- `/dashboard` — product list with the same search / category filter /
  pagination as the public catalog.
- `/dashboard/products/new` and `/dashboard/products/[id]` — one form with the
  three language pairs grouped in tabs, category dropdown, optional price
  (empty = hidden on the site), visibility toggle, `is_kilif` toggle, drag-to-
  reorder image upload, and — for seat covers — the color-picker grid described
  in §9. **The SKU field is displayed read-only** after creation and is never
  editable.
- `/dashboard/categories` and `/dashboard/colors` — simple CRUD so new
  categories and palette colors never require a code change.

Mutations run as **Server Actions** against the user's Supabase session, and each
one calls `revalidatePath` for the affected public routes. That is the mechanism
behind the approved ISR strategy: pages are served as static HTML until the owner
edits something, then the affected pages rebuild within seconds.

## 9. `özel kılıf` QR catalog and configurator

A standalone, deliberately light page at `/[locale]/kilif`, with no site header
or navigation — it opens straight from a QR scan, like a restaurant menu, and
supports all three languages.

Each item shows its image, name, optional price, SKU, and an **"order"** button
opening WhatsApp with a pre-filled message containing the SKU.

### Configurator — SVG first, photo-ready

You confirmed there are no suitable base photos yet. Photo-based tinting also
carries a hard constraint worth recording: multiply-blend recoloring only works
over a **light, neutral** base image — a photo of a black cover cannot be turned
beige — and each masked zone must be drawn by hand.

So the MVP renders a **hand-authored SVG of a car seat** with four independently
fillable zones: `front`, `side`, `stitching`, `headrest`. Changing a color sets
that path's `fill`. This works for hundreds of products with zero per-product
asset work and keeps the QR page small on mobile data.

The data shape is built to accept photos later **without a migration**:

```json
{
  "render": "svg",
  "template": "seat-front-v1",
  "zones": {
    "front":     { "colors": [1, 3, 7] },
    "side":      { "colors": [1, 3] },
    "stitching": { "colors": [2, 9] },
    "headrest":  { "colors": [1, 3, 7] }
  }
}
```

When real photography exists, `render` becomes `"photo"` and the template gains
base-image and mask paths. Existing SVG products keep working untouched, because
the renderer branches on `render`.

Color ids are validated against the `colors` table on read; an id that no longer
exists is skipped rather than crashing the page.

Chosen colors are mirrored into the URL (`?front=1&side=3&…`) so a customer can
send their exact combination to a friend, and the WhatsApp message names each
zone's chosen color in the viewer's language alongside the SKU.

**In the dashboard this is never JSON.** The owner sees four labeled rows of
color swatches — one row per zone — and clicks the ones available for that
product.

## 10. Supabase setup (manual steps)

These require the project owner's account and cannot be scripted from here:

1. Create a new project at supabase.com; choose the region closest to Turkey
   (Frankfurt).
2. Copy the Project URL and the `anon` public key into `.env.local`.
3. Run `supabase/schema.sql` in the SQL editor.
4. Create a **public** storage bucket named `product-images`.
5. **Authentication → Providers → Email: turn off "Enable sign-ups."**
6. Create the owner's user manually under Authentication → Users.

### Environment variables

`.env.example` is committed with empty values; `.env.local` is gitignored. No
secret ever enters git.

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_SITE_URL=
```

The service-role key is deliberately **not** used. Every write happens through
the owner's authenticated session under RLS, so there is no all-powerful key to
leak from a server bundle.

## 11. Visual identity

Derived from the actual logo, not from a generic template.

- **Colors:** red `#EA1B25`, black `#000000`, white `#FFFFFF`, with a small set
  of neutral grays for surfaces and borders. Red is the accent and call-to-action
  color; black carries structure. No gradients-on-glass, no purple/indigo, none
  of the default AI-project palette.
- **Logo shape:** inflated 3D bubble letters with a heavy black outline under a
  curved racing-stripe swoosh. Sporty and youthful, not cold and technical. The
  swoosh is reused as a recurring section divider motif.
- **Type:** **Changa** for headings (wide, rounded, matches the logo's weight)
  and **Cairo** for body text, self-hosted through `next/font/google` with the
  `arabic`, `latin` and `latin-ext` subsets.

### Two verification tasks, not assumptions

1. **Turkish glyph coverage.** Cairo covers `ı ş ğ ç ö ü`. Changa must be
   checked against the actual font file rather than assumed; if any Turkish
   glyph is missing or poorly drawn, headings fall back to a different display
   face and the substitution is reported.
2. **Logo asset preparation.** The supplied `logo .jpg` is a 960×960 JPEG on an
   opaque white background with wide margins, so it would render as a white box
   on the black and red sections. The original file stays where it is,
   untouched. A copy goes to `public/brand/logo.jpg`, plus a trimmed
   transparent PNG. The plan originally called for a redrawn SVG wordmark for
   the header and favicon; on the shop owner's instruction (commit
   `611327a`) the real logo is used instead — the trimmed transparent PNG in
   the header (`src/components/brand/Logo.tsx`) and `src/app/icon.png` as the
   favicon.

## 12. Testing

- **Vitest** for pure logic: SKU formatting, the WhatsApp message builder,
  price display when null, `configurator_zones` parsing and validation, and the
  site-origin resolver.
- **Playwright** smoke suite: each locale renders with the correct `lang`/`dir`;
  the language switcher preserves the current product; catalog search, filter
  and pagination work; the `kilif` page renders without a header; changing a
  configurator color updates the SVG and the WhatsApp link.
- SQL-level checks that RLS actually blocks an anonymous write and hides
  invisible products — the security claim is verified, not asserted.

## 13. Build order

1. Scaffold, Node pinning, Tailwind, brand tokens, fonts, logo assets
2. i18n routing, layouts, header/footer, language switcher
3. `schema.sql`, RLS, SKU trigger, Supabase client wiring
4. Dashboard: auth, product CRUD, image upload, categories, colors
5. Public site: home, catalog with search/filter/pagination, product, contact
6. `özel kılıf` QR catalog and the SVG configurator
7. SEO pass: sitemap, robots, JSON-LD, hreflang audit

## 14. Open items deferred by decision

- Real product photography and photo-mask templates for the configurator.
- The production domain and its `NEXT_PUBLIC_SITE_URL`.
- Confirmed opening hours.
- The QR code image itself, generated once the deployed `kilif` URL exists.
