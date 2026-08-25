# OMA Oto Aksesuar

The website for OMA Oto Aksesuar, a car-accessories shop in Şehitkamil,
Gaziantep, Turkey. This is Phase 1: the i18n foundation and static shell.
Phases 2+ (a product catalog served from Supabase, the dashboard, full SEO)
build on top of it.

## Locales and URL shapes

Three locales, each on its own path prefix (`localePrefix: 'always'`, so the
default locale is prefixed too):

| Locale | Prefix | Default |
| --- | --- | --- |
| Arabic | `/ar` | yes |
| Turkish | `/tr` | |
| English | `/en` | |

A first-time visit to `/` is routed by the browser's `Accept-Language`: a
Turkish browser lands on `/tr`, an English one on `/en`, anything else falls
back to `/ar`. Page slugs are localized per §4 of the design spec, e.g. the
catalog is `/ar/montajat`, `/tr/urunler`, `/en/products`. See
`src/i18n/routing.ts` for the full pathname table.

The `/dashboard` route is a separate, non-locale-prefixed admin shell
(`noindex`), unrelated to the public site's locale routing.

## Running it

```bash
npm run dev     # start the dev server at localhost:3000
npm run build   # production build
npm run start   # run a production build locally
```

Node is pinned via `.nvmrc` and `package.json#engines` to `>=24.0.0 <27.0.0`.
Use a Node version manager that reads `.nvmrc` (e.g. `nvm use`) before
running anything above.

## Testing

```bash
npm test           # Vitest: pure logic (config, routing, the site-url resolver)
npm run test:e2e   # Playwright: rendered behaviour, in a real browser
npm run verify:static
```

`npm run verify:static` runs `next build` and asserts that every `/[locale]`
route is still statically prerendered (`●` in the build's route table, not
`ƒ`). This has no build error, no test failure and no runtime symptom on its
own — a missing `setRequestLocale(locale)` call in a page or layout silently
demotes the whole route to server-rendered-on-demand. Run this after any
change to a file under `src/app/(public)/[locale]/` or `src/i18n/`.

`npm run test:e2e` runs against two Playwright projects: `chromium` (desktop)
and `mobile-chromium` (a phone viewport). This shop's customers arrive from
WhatsApp links and a QR sticker in the shop, so the mobile project isn't
optional coverage — it's the primary way real visitors will see the site.

## Environment variables

Copy `.env.example` to `.env.local` and fill in what Phase 2 needs
(Supabase credentials). Only `.env.example` is committed — `.gitignore`
excludes every other `.env*` file. `NEXT_PUBLIC_SITE_URL` can stay empty
locally and on Vercel previews; set it once a real domain is attached (see
`src/lib/site-url.ts`, which falls back to `VERCEL_URL` and then
`localhost:3000` when it's unset).

## Where the shop's facts live

Name, phone, address and social links are defined exactly once, in
`src/config/shop.ts`, and frozen at runtime (`Object.freeze`, not just
`as const`, which only guarantees immutability at compile time). Every
consumer — the header, the footer, e2e tests — imports from there. Do not
hardcode the phone number, address or opening hours anywhere else.

Opening hours are genuinely unknown and must never be invented. The UI says
"contact us to confirm" instead. This is enforced in three independent
places: a config test, a rendered-copy e2e assertion (checked against
several phrasings in all three languages), and the copy itself.

## Module resolution: three conventions, on purpose

Three different import styles coexist in this repo, each deliberately scoped
to where it's used:

- **`src/**/*.test.ts` (Vitest):** relative imports only (`./shop`,
  `./routing`). `vitest.config.ts` has no path-alias plugin — every Phase 1
  unit test imports its subject from the same directory, so it's never
  needed. Add `vite-tsconfig-paths` if a later phase needs it.
- **`e2e/**/*.spec.ts` (Playwright):** the `@/` alias (e.g.
  `@/config/shop`), same as application code, resolved via `tsconfig.json`'s
  `paths`.
- **`scripts/check-static-locales.mjs`:** imports `../src/i18n/routing.ts`
  with a literal `.ts` extension, relying on Node 24's built-in TypeScript
  type-stripping rather than a bundler or path alias, since it's a plain
  Node script run outside of Next's or Vitest's module resolution.

If you're adding a new test or script, match the convention of the
directory you're in rather than introducing a fourth.
