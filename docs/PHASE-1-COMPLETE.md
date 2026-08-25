# Phase 1 complete — foundation & i18n shell

Branch `phase-1-foundation`, 20 commits from `9bebce0` to HEAD.

## What ships

A trilingual, statically prerendered marketing shell for OMA Oto Aksesuar.

- **Locales** `/ar` (default, RTL), `/tr`, `/en`, each a real URL prefix with
  localized slugs (`/ar/montajat`, `/tr/urunler`, `/en/products`). A first-time
  visitor is routed by browser language, falling back to Arabic.
- **Brand** the shop's real logo in the header and as the favicon; red `#EA1B25`
  / black / white; Changa headings and Cairo body, with the `latin-ext` subset
  that Turkish `ş ğ İ` actually need.
- **Chrome** responsive header with a language switcher that preserves the
  current page, and a footer carrying the real phone, address, WhatsApp, call,
  Google Maps and social links — all read from `src/config/shop.ts`.
- **Pages** home, products, about, contact per locale (placeholders awaiting
  Phase 3 content), plus a localized branded 404.
- **Dashboard** a separate root at `/dashboard`, never locale-prefixed, always
  `noindex`.

## What is deliberately absent

No database, no products, no images, no dashboard functionality, no sitemap,
robots.txt or JSON-LD. Those are Phases 2-4. An empty-looking home page is
expected at this stage.

## Verification

    npm test              # 18 unit tests
    npm run test:e2e      # 46 end-to-end tests, desktop + mobile
    npm run verify:static # guards SEO-critical static prerendering

`verify:static` exists because next-intl silently degrades a route from static
to dynamic if a page or layout reads translations without calling
`setRequestLocale(locale)` — no build error, no test failure, no runtime symptom.
That failure occurred twice during Phase 1. The guard asserts the static marker
positively and derives the expected route count from the locale list and the
filesystem, so it does not drift as pages are added.

## Known limitations carried forward

- **404 pages have no server-rendered body.** Title, description, hreflang and
  `noindex` reach the raw HTML, but the visible content hydrates client-side.
  Real browsers see a fully branded localized page; a client without JavaScript
  sees nothing. Fixing this means replacing the `notFound()` catch-all with
  statically prerendered per-locale 404s behind a middleware rewrite.
- **Every page under a locale shares one title and description.** Per-page
  metadata belongs with the real content in Phase 3.
- `public/brand/logo.jpg` is an unreferenced archival copy of the root
  `logo .jpg`, kept for Phase 3's Open Graph image.
- `npm run verify:static` prints a Node `MODULE_TYPELESS_PACKAGE_JSON` warning.
  Harmless; silencing it means adding `"type": "module"` to `package.json`,
  which is a decision, not a cleanup.

## Next: Phase 2

Requires a Supabase project, which only the shop owner can create. See
`docs/superpowers/specs/2026-08-23-oma-oto-aksesuar-design.md` §10 for the
manual setup steps and §5 for the schema.
