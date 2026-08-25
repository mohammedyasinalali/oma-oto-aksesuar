# Phase 1 — Foundation & i18n Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A deployable, trilingual (ar/tr/en) Next.js shell carrying the OMA brand identity, with real URL-segment locale routing, correct RTL, and a working header/footer — no database yet.

**Architecture:** Next.js App Router with two root layouts split by route group: `(public)/[locale]/` for the site and `(admin)/dashboard/` for the owner's panel. next-intl provides locale negotiation, localized pathnames, and message loading through `src/proxy.ts` (the Next.js 16 replacement for `middleware.ts`). Brand colors and fonts are declared once as Tailwind v4 theme tokens.

**Tech Stack:** Next.js 16.3.2, React 19.2.8, TypeScript, Tailwind CSS 4.3.3, next-intl 4.13.7, Vitest 4.1.11, Playwright 1.62.1

**Spec:** `docs/superpowers/specs/2026-08-23-oma-oto-aksesuar-design.md`

## Global Constraints

These apply to every task in this plan. Values are copied verbatim from the spec.

- **Locales:** `ar` (default, `dir="rtl"`), `tr`, `en`. Locale is always a URL prefix; never a client-side toggle.
- **Brand colors:** red `#EA1B25`, black `#000000`, white `#FFFFFF`. No other accent color. No gradients-on-glass, no purple/indigo.
- **Fonts:** Changa (headings), Cairo (body). Both **must** load subsets `['arabic', 'latin', 'latin-ext']`. Verified against Google Fonts CSS on 2026-08-23: Turkish `ş Ş ğ Ğ İ` live in the `latin-ext` subset (U+0100–02BA) while `ı ç ö ü` live in `latin` (U+0000–00FF, U+0131). Omitting `latin-ext` silently breaks Turkish text.
- **Opening hours:** never state any. UI uses a localized "contact us to confirm our hours" string only.
- **Shop facts** come from `src/config/shop.ts` only. Never hardcode the phone, address, or social URLs in a component.
- **Directionality:** use Tailwind logical properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `text-start`, `text-end`, `start-*`, `end-*`). Never `pl-*`, `pr-*`, `left-*`, `right-*` for layout.
- **No secrets in git.** `.env.local` is gitignored; `.env.example` holds empty keys.
- **No absolute URLs hardcoded.** Always resolve through `getSiteUrl()`.
- **Dashboard** is never localized by next-intl and is always `noindex, nofollow`.

## Phase Roadmap

This plan is Phase 1 of 4. Later phases get their own plans, written after this one is executed and reviewed.

| Phase | Delivers | Plan |
|---|---|---|
| **1. Foundation & i18n** | Trilingual branded shell, RTL, header/footer | *this plan* |
| 2. Data layer & dashboard | `schema.sql`, RLS, SKU trigger, auth, product CRUD, image upload | after Phase 1 review |
| 3. Public site & SEO | Home, catalog with search/filter/pagination, product page, sitemap, JSON-LD | after Phase 2 review |
| 4. `özel kılıf` QR catalog | Standalone catalog, SVG configurator, WhatsApp ordering | after Phase 3 review |

---

## File Structure

| File | Responsibility |
|---|---|
| `src/config/shop.ts` | Every shop fact + link builders (`whatsappLink`, `telLink`, `mapsLink`) |
| `src/lib/site-url.ts` | Resolves the site origin without a hardcoded domain |
| `src/i18n/routing.ts` | Locale list, default, localized pathnames map |
| `src/i18n/navigation.ts` | Locale-aware `Link`, `redirect`, `usePathname`, `useRouter` |
| `src/i18n/request.ts` | Per-request locale + message loading |
| `src/proxy.ts` | Locale negotiation (Phase 2 adds Supabase session refresh here) |
| `messages/{ar,tr,en}.json` | UI copy per locale |
| `src/app/(public)/[locale]/layout.tsx` | `<html lang dir>`, fonts, next-intl provider |
| `src/app/(public)/[locale]/(site)/layout.tsx` | Header + Footer wrapper |
| `src/app/(admin)/dashboard/layout.tsx` | Second root layout, `noindex` |
| `src/components/site/Header.tsx` | Logo, nav, language switcher |
| `src/components/site/LanguageSwitcher.tsx` | Client component preserving the current route |
| `src/components/site/Footer.tsx` | Address, contact links, social |
| `src/components/brand/Logo.tsx` | The shop's real logo (public/brand/logo.png) via next/image |
| `src/app/globals.css` | Tailwind v4 `@theme` brand tokens |
| `public/brand/` | `logo.jpg`, `logo.png` (transparent), `favicon.ico` |

---

### Task 1: Scaffold the Next.js project without destroying existing files

The project folder already contains `logo .jpg`, `docs/`, `.git/` and `.gitignore`. `create-next-app` refuses to run in a directory containing unrecognized files, so scaffold into a temporary directory and move the result in.

**Files:**
- Create: everything `create-next-app` generates, plus `.nvmrc`
- Modify: `package.json` (add `engines`)

**Interfaces:**
- Consumes: nothing
- Produces: a working `npm run dev` / `npm run build`; the `@/*` import alias mapping to `src/*`

- [ ] **Step 1: Scaffold into a temp directory**

```bash
export PATH="/opt/homebrew/bin:$PATH"
cd /tmp
rm -rf oma-scaffold
npx --yes create-next-app@latest oma-scaffold \
  --typescript --tailwind --eslint --app --src-dir \
  --import-alias "@/*" --use-npm --yes
```

- [ ] **Step 2: Move the scaffold into the project, preserving existing files**

`node_modules` is copied last and separately because it is large; `.git` and `docs/` in the destination must survive.

```bash
cd /tmp/oma-scaffold
rm -rf .git
# copy everything except node_modules, including dotfiles
rsync -a --exclude node_modules ./ ~/Desktop/"oma oto aksesuar"/
rsync -a node_modules ~/Desktop/"oma oto aksesuar"/
cd ~/Desktop/"oma oto aksesuar"
ls -a
```

Expected: `package.json`, `src/`, `public/`, `tsconfig.json`, `next.config.ts` present alongside the pre-existing `logo .jpg`, `docs/`, `.git/`.

- [ ] **Step 3: Confirm the pre-existing files survived**

```bash
cd ~/Desktop/"oma oto aksesuar"
test -f "logo .jpg" && echo "LOGO OK"
test -f docs/superpowers/specs/2026-08-23-oma-oto-aksesuar-design.md && echo "SPEC OK"
git log --oneline
```

Expected: `LOGO OK`, `SPEC OK`, and the design-spec commit still in the log. If any is missing, stop — the rsync overwrote something it should not have.

- [ ] **Step 4: Pin the Node version**

Local Homebrew Node is 26 (Current); Vercel runs LTS. Declare a range both satisfy, and record the target for Vercel.

Create `.nvmrc`:

```
24
```

Add to `package.json` at the top level:

```json
  "engines": {
    "node": ">=24.0.0 <27.0.0"
  },
```

- [ ] **Step 5: Verify a clean production build**

```bash
cd ~/Desktop/"oma oto aksesuar"
export PATH="/opt/homebrew/bin:$PATH"
npm run build
```

Expected: build completes with no errors. Record the exact installed versions for the record:

```bash
npm ls next react next-intl tailwindcss typescript --depth=0
```

- [ ] **Step 6: Merge the generated .gitignore with the existing one**

The scaffold overwrote `.gitignore`. Confirm it still ignores our entries; add any that are missing:

```bash
grep -qxF '.env.local' .gitignore || echo '.env.local' >> .gitignore
grep -qxF '.DS_Store' .gitignore || echo '.DS_Store' >> .gitignore
grep -qxF '/playwright-report/' .gitignore || echo '/playwright-report/' >> .gitignore
grep -qxF '/test-results/' .gitignore || echo '/test-results/' >> .gitignore
grep -c . .gitignore
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js app with TypeScript and Tailwind"
```

---

### Task 2: Prepare brand assets from the real logo

The supplied logo is a 960×960 JPEG, red and black artwork on an **opaque white** background with wide margins. Used as-is it renders a white box over the site's black and red sections. The original at the project root must remain untouched.

**Files:**
- Create: `public/brand/logo.jpg`, `public/brand/logo.png`, `src/app/icon.png`
- Read-only: `logo .jpg` (never modified, never moved)

**Interfaces:**
- Consumes: nothing
- Produces: `public/brand/logo.png` — trimmed, transparent-background PNG for use on any background

- [ ] **Step 1: Install ImageMagick**

No image tooling exists on this machine (verified 2026-08-23: no `magick`, `convert`, `potrace`, `inkscape`, or Pillow). **Ask the user before running this** — it is a system-level install.

```bash
brew install imagemagick
magick -version
```

- [ ] **Step 2: Copy the original into the project untouched**

```bash
cd ~/Desktop/"oma oto aksesuar"
mkdir -p public/brand
cp "logo .jpg" public/brand/logo.jpg
```

- [ ] **Step 3: Produce a trimmed, transparent PNG**

`-fuzz` tolerates the JPEG compression noise around the white background; `-trim` removes the wide empty margin so the logo can be sized by its actual artwork.

```bash
magick public/brand/logo.jpg \
  -fuzz 12% -transparent white \
  -trim +repage \
  public/brand/logo.png
magick identify public/brand/logo.png
```

Expected: a PNG noticeably smaller than 960×960 (the artwork occupies roughly the middle third vertically), reported with an alpha channel.

- [ ] **Step 4: Verify transparency actually took**

Composite the result over black. If the white background survived, this will show a white slab.

```bash
magick public/brand/logo.png -background black -flatten /tmp/logo-on-black.png
magick identify -format "%[opaque]\n" public/brand/logo.png
```

Expected: `identify` reports `false` for `%[opaque]` (meaning the image has transparent pixels). Open `/tmp/logo-on-black.png` and confirm the red letters sit on black with no white rectangle. If a white halo rings the letters, raise `-fuzz` to `18%` and repeat.

- [ ] **Step 5: Generate the favicon**

Next.js App Router serves `src/app/icon.png` as the favicon automatically.

```bash
magick public/brand/logo.png -resize 512x512 \
  -background none -gravity center -extent 512x512 \
  src/app/icon.png
magick identify src/app/icon.png
```

- [ ] **Step 6: Commit**

```bash
git add public/brand src/app/icon.png "logo .jpg"
git commit -m "feat: add brand logo assets with transparent variant"
```

---

### Task 3: Brand design tokens and fonts

**Files:**
- Modify: `src/app/globals.css`
- Create: `src/lib/fonts.ts`

**Interfaces:**
- Consumes: nothing
- Produces: `fontHeading` and `fontBody` (next/font objects exposing `.variable`); CSS custom properties `--color-brand-red`, `--color-brand-black`, `--font-heading`, `--font-body`

- [ ] **Step 1: Declare the fonts with all three required subsets**

Create `src/lib/fonts.ts`:

```typescript
import { Changa, Cairo } from 'next/font/google';

// 'latin-ext' is REQUIRED, not optional: Turkish ş Ş ğ Ğ İ live in the
// latin-ext subset (U+0100-02BA). Dropping it silently falls back to a
// system font for those glyphs only, which looks broken mid-word.
// Verified against fonts.googleapis.com CSS on 2026-08-23.
// Changa and Cairo are BOTH variable fonts (their Google CSS declares
// `font-weight: 400 700`). next/font/google throws if you pass a `weight`
// array for a variable font -- omit it and the whole axis is available.
export const fontHeading = Changa({
  subsets: ['arabic', 'latin', 'latin-ext'],
  variable: '--font-heading-face',
  display: 'swap',
});

export const fontBody = Cairo({
  subsets: ['arabic', 'latin', 'latin-ext'],
  variable: '--font-body-face',
  display: 'swap',
});
```

- [ ] **Step 2: Declare brand tokens in Tailwind v4**

Tailwind v4 configures the theme in CSS, not `tailwind.config.js`. Replace the contents of `src/app/globals.css`:

```css
@import "tailwindcss";

@theme {
  --color-brand-red: #EA1B25;
  --color-brand-red-dark: #C1141C;
  --color-brand-black: #000000;
  --color-brand-white: #FFFFFF;

  --color-surface: #FFFFFF;
  --color-surface-muted: #F4F4F5;
  --color-border-subtle: #E4E4E7;
  --color-ink: #18181B;
  --color-ink-muted: #52525B;

  /* These must match the `variable:` names in src/lib/fonts.ts exactly. */
  --font-heading: var(--font-heading-face), system-ui, sans-serif;
  --font-body: var(--font-body-face), system-ui, sans-serif;
}

body {
  background-color: var(--color-surface);
  color: var(--color-ink);
  font-family: var(--font-body);
}

h1, h2, h3, h4 {
  font-family: var(--font-heading);
  font-weight: 700;
}
```

- [ ] **Step 3: Verify the font variable names line up**

`next/font` emits a CSS custom property named exactly by its `variable:` option, and the `@theme` block consumes it. A typo here fails silently -- text renders in `system-ui` and nothing errors. Confirm the two files agree:

```bash
grep -o "\-\-font-[a-z-]*" src/lib/fonts.ts src/app/globals.css | sort -u
```

Expected: `--font-heading-face` and `--font-body-face` each appear in **both** files, plus `--font-heading` and `--font-body` in `globals.css` only.

- [ ] **Step 4: Commit**

```bash
git add src/lib/fonts.ts src/app/globals.css
git commit -m "feat: add brand color tokens and Arabic/Turkish-capable fonts"
```

---

### Task 4: Shop config and site-URL resolver (TDD)

**Files:**
- Create: `src/config/shop.ts`, `src/lib/site-url.ts`
- Test: `src/config/shop.test.ts`, `src/lib/site-url.test.ts`
- Modify: `package.json` (test script), create `vitest.config.ts`

**Interfaces:**
- Consumes: nothing
- Produces:
  - `shop` — runtime-frozen object with `name`, `phoneE164: string`, `phoneDisplay: string`, `address`, `social`
  - `whatsappLink(message?: string): string`
  - `telLink(): string`
  - `mapsLink(): string`
  - `getSiteUrl(env?: Record<string, string | undefined>): string`

- [ ] **Step 1: Install and configure Vitest**

```bash
export PATH="/opt/homebrew/bin:$PATH"
npm install -D vitest@4 @vitejs/plugin-react vite-tsconfig-paths
```

Create `vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
```

Add to `package.json` scripts:

```json
    "test": "vitest run",
    "test:watch": "vitest"
```

- [ ] **Step 2: Write the failing tests**

Create `src/config/shop.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { shop, whatsappLink, telLink, mapsLink } from './shop';

describe('shop config', () => {
  it('stores the phone number in E.164 form', () => {
    expect(shop.phoneE164).toBe('+905343641280');
  });

  // Walks the WHOLE object graph, not just top-level keys. The constraint is
  // "no opening-hours field of any kind, anywhere" -- a shallow check for two
  // literal spellings would miss shop.address.hours, `businessHours`,
  // `schedule`, `workingHours`, or `availability`.
  it('never exposes opening hours anywhere in the object graph', () => {
    const keys: string[] = [];
    const walk = (value: unknown) => {
      if (value && typeof value === 'object') {
        for (const [key, child] of Object.entries(value)) {
          keys.push(key);
          walk(child);
        }
      }
    };
    walk(shop);

    const offenders = keys.filter((k) => /hour|schedule|open|availab/i.test(k));
    expect(offenders).toEqual([]);
  });

  it('is frozen at runtime, not merely readonly in the type system', () => {
    expect(Object.isFrozen(shop)).toBe(true);
    expect(Object.isFrozen(shop.address)).toBe(true);
    expect(Object.isFrozen(shop.social)).toBe(true);
  });
});

describe('whatsappLink', () => {
  it('builds a bare wa.me link with digits only, no plus sign', () => {
    expect(whatsappLink()).toBe('https://wa.me/905343641280');
  });

  it('URL-encodes an Arabic message into the text parameter', () => {
    const link = whatsappLink('مرحبا OMA-KLF-0123');
    expect(link.startsWith('https://wa.me/905343641280?text=')).toBe(true);
    expect(link).toContain(encodeURIComponent('مرحبا OMA-KLF-0123'));
    expect(link).not.toContain(' ');
  });

  it('omits the text parameter for an empty message', () => {
    expect(whatsappLink('')).toBe('https://wa.me/905343641280');
  });
});

describe('telLink', () => {
  it('keeps the plus sign for tel: URIs', () => {
    expect(telLink()).toBe('tel:+905343641280');
  });
});

describe('mapsLink', () => {
  it('points at Google Maps search with the encoded address', () => {
    const link = mapsLink();
    expect(link.startsWith('https://www.google.com/maps/search/?api=1&query=')).toBe(true);
    expect(link).not.toContain(' ');
  });
});
```

Create `src/lib/site-url.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { getSiteUrl } from './site-url';

describe('getSiteUrl', () => {
  it('prefers NEXT_PUBLIC_SITE_URL when set', () => {
    expect(getSiteUrl({ NEXT_PUBLIC_SITE_URL: 'https://omaoto.com' }))
      .toBe('https://omaoto.com');
  });

  it('strips a trailing slash so callers can concatenate paths safely', () => {
    expect(getSiteUrl({ NEXT_PUBLIC_SITE_URL: 'https://omaoto.com/' }))
      .toBe('https://omaoto.com');
  });

  it('falls back to the Vercel deployment URL with an https scheme', () => {
    expect(getSiteUrl({ VERCEL_URL: 'oma-abc123.vercel.app' }))
      .toBe('https://oma-abc123.vercel.app');
  });

  it('falls back to localhost when nothing is configured', () => {
    expect(getSiteUrl({})).toBe('http://localhost:3000');
  });
});
```

- [ ] **Step 3: Run the tests to verify they fail**

```bash
npm test
```

Expected: FAIL — `Failed to resolve import "./shop"` and `"./site-url"`.

- [ ] **Step 4: Implement `src/config/shop.ts`**

```typescript
// `as const` alone is a COMPILE-TIME guarantee only -- it vanishes at runtime,
// so a .js consumer, an `as any` cast, or a JSON round-trip could still mutate
// these facts silently. Object.freeze makes the guarantee real. Nested objects
// need their own freeze; Object.freeze is shallow.
export const shop = Object.freeze({
  name: 'OMA Oto Aksesuar',
  phoneE164: '+905343641280',
  phoneDisplay: '+90 534 364 12 80',
  address: Object.freeze({
    street: 'Aydınlar Mah., 03073 Nolu Cad. No:17H',
    district: 'Şehitkamil',
    city: 'Gaziantep',
    country: 'TR',
    full: 'Aydınlar Mah., 03073 Nolu Cad. No:17H, Şehitkamil / Gaziantep',
  }),
  social: Object.freeze({
    facebook:
      'https://www.facebook.com/p/OMA-oto-aksesuar-لزينة-واكسسوار-السيارات-OMA-100063541012561/',
    tiktok: 'https://www.tiktok.com/@omaotoaksesuar',
  }),
} as const);

/** wa.me requires digits only — a leading '+' produces a broken link. */
export function whatsappLink(message?: string): string {
  const digits = shop.phoneE164.replace(/\D/g, '');
  const base = `https://wa.me/${digits}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

/** tel: keeps the '+' so the dialer knows it is international. */
export function telLink(): string {
  return `tel:${shop.phoneE164}`;
}

export function mapsLink(): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${shop.name}, ${shop.address.full}`,
  )}`;
}
```

- [ ] **Step 5: Implement `src/lib/site-url.ts`**

```typescript
type Env = Record<string, string | undefined>;

/**
 * Resolves the public origin without ever hardcoding a domain, so the site
 * works on localhost and on Vercel preview URLs before a real domain exists.
 */
export function getSiteUrl(env: Env = process.env as Env): string {
  const configured = env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/+$/, '');
  if (env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return 'http://localhost:3000';
}
```

- [ ] **Step 6: Run the tests to verify they pass**

```bash
npm test
```

Expected: PASS, 12 tests.

- [ ] **Step 7: Create `.env.example`**

```
# Supabase — filled in during Phase 2
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# Public origin. Leave empty locally and on Vercel previews;
# set it once a real domain is attached.
NEXT_PUBLIC_SITE_URL=
```

- [ ] **Step 8: Commit**

```bash
git add src/config src/lib vitest.config.ts package.json package-lock.json .env.example
git commit -m "feat: add shop config, link builders, and site URL resolver"
```

---

### Task 5: next-intl routing with localized pathnames

**Files:**
- Create: `src/i18n/routing.ts`, `src/i18n/navigation.ts`, `src/i18n/request.ts`, `src/proxy.ts`
- Create: `messages/ar.json`, `messages/tr.json`, `messages/en.json`
- Modify: `next.config.ts`
- Test: `src/i18n/routing.test.ts`

**Interfaces:**
- Consumes: nothing
- Produces:
  - `routing` — the next-intl routing object (`routing.locales`, `routing.defaultLocale`)
  - `Link`, `redirect`, `usePathname`, `useRouter`, `getPathname` from `src/i18n/navigation.ts`
  - Message namespaces `nav`, `common`, `contact`, `footer`

**Note on file naming:** Next.js 16 renamed `middleware.ts` to `proxy.ts`. This plan uses `proxy.ts`. Phase 2 will add Supabase session refresh to this same file — both next-intl and Supabase want to own it, so it must stay a single composed entry point.

- [ ] **Step 1: Install next-intl**

```bash
export PATH="/opt/homebrew/bin:$PATH"
npm install next-intl@4
```

- [ ] **Step 2: Write the failing test**

Create `src/i18n/routing.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { routing } from './routing';

describe('routing', () => {
  it('supports exactly the three shop locales', () => {
    expect([...routing.locales].sort()).toEqual(['ar', 'en', 'tr']);
  });

  it('defaults to Arabic', () => {
    expect(routing.defaultLocale).toBe('ar');
  });

  it('always prefixes the locale, including the default', () => {
    expect(routing.localePrefix).toBe('always');
  });

  it('localizes the catalog slug per locale', () => {
    const catalog = routing.pathnames?.['/products'];
    expect(catalog).toEqual({
      ar: '/montajat',
      tr: '/urunler',
      en: '/products',
    });
  });

  it('keeps the [sku] dynamic segment in every localized product path', () => {
    const product = routing.pathnames?.['/products/[sku]'] as Record<string, string>;
    for (const locale of ['ar', 'tr', 'en']) {
      expect(product[locale]).toContain('[sku]');
    }
  });

  it('uses one shared slug for the QR seat-cover catalog', () => {
    expect(routing.pathnames?.['/kilif']).toBe('/kilif');
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

```bash
npm test src/i18n/routing.test.ts
```

Expected: FAIL — `Failed to resolve import "./routing"`.

- [ ] **Step 4: Implement `src/i18n/routing.ts`**

Slugs are Latin script in all three locales, including Arabic. Arabic-script slugs percent-encode into unreadable strings when pasted into WhatsApp, and WhatsApp is this shop's main channel.

```typescript
import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['ar', 'tr', 'en'],
  defaultLocale: 'ar',
  localePrefix: 'always',
  pathnames: {
    '/': '/',
    '/products': {
      ar: '/montajat',
      tr: '/urunler',
      en: '/products',
    },
    '/products/[sku]': {
      ar: '/montajat/[sku]',
      tr: '/urunler/[sku]',
      en: '/products/[sku]',
    },
    '/about': {
      ar: '/man-nahnu',
      tr: '/hakkimizda',
      en: '/about',
    },
    '/contact': {
      ar: '/tawasol',
      tr: '/iletisim',
      en: '/contact',
    },
    '/kilif': '/kilif',
  },
});

export type Locale = (typeof routing.locales)[number];

export const localeDirection: Record<Locale, 'rtl' | 'ltr'> = {
  ar: 'rtl',
  tr: 'ltr',
  en: 'ltr',
};

export const localeLabels: Record<Locale, string> = {
  ar: 'العربية',
  tr: 'Türkçe',
  en: 'English',
};
```

- [ ] **Step 5: Run the test to verify it passes**

```bash
npm test src/i18n/routing.test.ts
```

Expected: PASS, 6 tests.

- [ ] **Step 6: Implement navigation and request config**

Create `src/i18n/navigation.ts`:

```typescript
import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
```

Create `src/i18n/request.ts`:

```typescript
import * as rootParams from 'next/root-params';
import { notFound } from 'next/navigation';
import { getRequestConfig } from 'next-intl/server';
import { hasLocale } from 'next-intl';
import { routing } from './routing';

export default getRequestConfig(async ({ locale }) => {
  if (!locale) {
    const paramValue = await rootParams.locale();
    if (hasLocale(routing.locales, paramValue)) {
      locale = paramValue;
    } else {
      notFound();
    }
  }

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
```

- [ ] **Step 7: Wire the plugin into `next.config.ts`**

```typescript
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {};

export default withNextIntl(nextConfig);
```

- [ ] **Step 8: Create `src/proxy.ts`**

The matcher excludes `/dashboard` so the admin panel never receives a locale prefix, alongside the usual API and static exclusions.

```typescript
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  matcher: '/((?!api|dashboard|_next|_vercel|.*\\..*).*)',
};
```

- [ ] **Step 9: Create the message files**

`messages/ar.json`:

```json
{
  "nav": {
    "home": "الرئيسية",
    "products": "المنتجات",
    "about": "عن المحل",
    "contact": "تواصل معنا"
  },
  "common": {
    "shopName": "OMA لزينة واكسسوار السيارات",
    "tagline": "كل اكسسوارات سيارتك بمكان واحد",
    "language": "اللغة"
  },
  "contact": {
    "whatsapp": "واتساب",
    "call": "اتصل فينا",
    "directions": "افتح بخرائط جوجل",
    "hoursUnknown": "تواصل معنا للتأكد من أوقات الدوام",
    "address": "العنوان"
  },
  "footer": {
    "followUs": "تابعنا",
    "rights": "جميع الحقوق محفوظة"
  }
}
```

`messages/tr.json`:

```json
{
  "nav": {
    "home": "Ana Sayfa",
    "products": "Ürünler",
    "about": "Hakkımızda",
    "contact": "İletişim"
  },
  "common": {
    "shopName": "OMA Oto Aksesuar",
    "tagline": "Aracınız için tüm aksesuarlar tek adreste",
    "language": "Dil"
  },
  "contact": {
    "whatsapp": "WhatsApp",
    "call": "Bizi Arayın",
    "directions": "Google Haritalar'da Aç",
    "hoursUnknown": "Çalışma saatlerimiz için bizimle iletişime geçin",
    "address": "Adres"
  },
  "footer": {
    "followUs": "Bizi Takip Edin",
    "rights": "Tüm hakları saklıdır"
  }
}
```

`messages/en.json`:

```json
{
  "nav": {
    "home": "Home",
    "products": "Products",
    "about": "About",
    "contact": "Contact"
  },
  "common": {
    "shopName": "OMA Oto Aksesuar",
    "tagline": "Every accessory for your car in one place",
    "language": "Language"
  },
  "contact": {
    "whatsapp": "WhatsApp",
    "call": "Call Us",
    "directions": "Open in Google Maps",
    "hoursUnknown": "Contact us to confirm our opening hours",
    "address": "Address"
  },
  "footer": {
    "followUs": "Follow Us",
    "rights": "All rights reserved"
  }
}
```

The Turkish file deliberately exercises `ı ş ğ İ ü` (`Hakkımızda`, `Ürünler`, `İletişim`, `Çalışma`) so the font subset constraint is visible the moment the site renders.

- [ ] **Step 10: Commit**

```bash
git add src/i18n src/proxy.ts messages next.config.ts package.json package-lock.json
git commit -m "feat: add next-intl routing with localized pathnames for ar/tr/en"
```

---

### Task 6: Locale layout with correct lang and dir

**Files:**
- Create: `src/app/(public)/[locale]/layout.tsx`
- Create: `src/app/(public)/[locale]/(site)/layout.tsx`
- Create: `src/app/(public)/[locale]/(site)/page.tsx`
- Create: `src/app/(admin)/dashboard/layout.tsx`, `src/app/(admin)/dashboard/page.tsx`
- Delete: `src/app/layout.tsx`, `src/app/page.tsx` (the scaffold's defaults)

**Interfaces:**
- Consumes: `routing`, `localeDirection` from Task 5; `fontHeading`, `fontBody` from Task 3
- Produces: a rendered `<html lang dir>` per locale; `generateStaticParams` enabling static rendering of all three locales

- [ ] **Step 1: Remove the scaffold's root layout and page**

Two root layouts cannot coexist with a top-level `app/layout.tsx`.

```bash
cd ~/Desktop/"oma oto aksesuar"
rm src/app/layout.tsx src/app/page.tsx
mkdir -p "src/app/(public)/[locale]/(site)" "src/app/(admin)/dashboard"
```

- [ ] **Step 2: Create the locale root layout**

`src/app/(public)/[locale]/layout.tsx`:

```tsx
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { routing, localeDirection, type Locale } from '@/i18n/routing';
import { fontHeading, fontBody } from '@/lib/fonts';
import '../../globals.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const dir = localeDirection[locale as Locale];

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${fontHeading.variable} ${fontBody.variable}`}
    >
      <body className="min-h-dvh antialiased">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Create a temporary site layout and home page**

The real Header and Footer arrive in Task 7. `src/app/(public)/[locale]/(site)/layout.tsx`:

```tsx
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col">{children}</div>;
}
```

`src/app/(public)/[locale]/(site)/page.tsx`:

```tsx
import { useTranslations } from 'next-intl';

export default function HomePage() {
  const t = useTranslations('common');
  return (
    <main className="mx-auto max-w-5xl px-4 py-16">
      <h1 className="text-4xl text-brand-red">{t('shopName')}</h1>
      <p className="mt-4 text-ink-muted">{t('tagline')}</p>
    </main>
  );
}
```

- [ ] **Step 4: Create the second root layout for the dashboard**

`src/app/(admin)/dashboard/layout.tsx`:

```tsx
import type { Metadata } from 'next';
import { fontBody } from '@/lib/fonts';
import '../../globals.css';

export const metadata: Metadata = {
  title: 'OMA — لوحة التحكم',
  robots: { index: false, follow: false },
};

export default function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className={fontBody.variable}>
      <body className="min-h-dvh bg-surface-muted antialiased">{children}</body>
    </html>
  );
}
```

`src/app/(admin)/dashboard/page.tsx`:

```tsx
export default function DashboardHome() {
  return <main className="p-8">لوحة التحكم — قيد الإنشاء</main>;
}
```

- [ ] **Step 5: Verify all three locales render with the right direction**

```bash
export PATH="/opt/homebrew/bin:$PATH"
npm run dev
```

In another terminal:

```bash
for L in ar tr en; do
  echo "--- /$L ---"
  curl -s "http://localhost:3000/$L" | grep -o '<html[^>]*>'
done
curl -s "http://localhost:3000/dashboard" | grep -o '<html[^>]*>'
```

Expected: `/ar` shows `dir="rtl"`, `/tr` and `/en` show `dir="ltr"`, and `/dashboard` renders without any locale redirect.

- [ ] **Step 6: Verify Turkish glyphs render in the real font**

```bash
curl -s "http://localhost:3000/tr" | grep -o 'Ürünler\|Hakkımızda\|İletişim'
```

Expected: the Turkish strings come back intact. Then open `http://localhost:3000/tr` in a browser and confirm `ı ş ğ İ ü` render in Cairo/Changa rather than dropping to a fallback face — a fallback is visible as a sudden change in letter weight mid-word.

- [ ] **Step 7: Verify the production build still passes**

```bash
npm run build
```

Expected: build succeeds, and the output lists `/ar`, `/tr`, `/en` as prerendered static routes.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add locale layouts with RTL support and separate dashboard root"
```

---

### Task 7: Header, language switcher, and footer

**Files:**
- Create: `src/components/brand/Logo.tsx`
- Create: `src/components/site/Header.tsx`
- Create: `src/components/site/LanguageSwitcher.tsx`
- Create: `src/components/site/Footer.tsx`
- Modify: `src/app/(public)/[locale]/(site)/layout.tsx`

**Interfaces:**
- Consumes: `Link`, `usePathname`, `useRouter` from `@/i18n/navigation`; `routing`, `localeLabels` from `@/i18n/routing`; `shop`, `whatsappLink`, `telLink`, `mapsLink` from `@/config/shop`
- Produces: `<Header />`, `<Footer />`, `<Logo />`

- [ ] **Step 1: Use the shop's real logo**

The shop owner has a real logo and it is already prepared: `public/brand/logo.png`
is the trimmed, transparent-background PNG produced in Task 2 (623x236, ~39KB).
Use it. Do NOT hand-draw an SVG approximation -- a redrawn wordmark will never
match the real bubble lettering and reads as a cheap imitation of the shop's own
brand.

`src/components/brand/Logo.tsx`:

```tsx
import Image from 'next/image';
import { shop } from '@/config/shop';

// The real logo, not a redrawn approximation. Explicit width/height keep the
// intrinsic 623x236 aspect ratio so the header never shifts while it loads.
// `priority` because it is above the fold on every page.
// An <img alt> gives a reliable accessible name -- more dependable across
// assistive tech than aria-label on an inline SVG.
export function Logo({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/logo.png"
      alt={shop.name}
      width={623}
      height={236}
      priority
      className={className}
    />
  );
}
```

Delete `src/components/brand/Wordmark.tsx` if it exists.

- [ ] **Step 2: Create the language switcher**

It must preserve the current route. next-intl's `usePathname` returns the *internal* pathname (`/products/[sku]`-shaped), and `useRouter.replace` re-localizes it — so switching language on a product page stays on that product instead of bouncing to the home page.

`src/components/site/LanguageSwitcher.tsx`:

```tsx
'use client';

import { useParams } from 'next/navigation';
import { useTransition } from 'react';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing, localeLabels, type Locale } from '@/i18n/routing';
import { useLocale, useTranslations } from 'next-intl';

export function LanguageSwitcher() {
  const t = useTranslations('common');
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const activeLocale = useLocale();
  const [isPending, startTransition] = useTransition();

  function switchTo(nextLocale: Locale) {
    startTransition(() => {
      router.replace(
        // @ts-expect-error -- params carries the dynamic segments for the
        // current route; next-intl cannot statically prove they match.
        { pathname, params },
        { locale: nextLocale },
      );
      // IMPLEMENTER NOTE, read before you run the build:
      // `@ts-expect-error` is a two-sided assertion. If this call does NOT
      // produce a type error, TypeScript reports "Unused '@ts-expect-error'
      // directive" and the build FAILS. Whether it errors depends on how
      // next-intl types `params` against the pathname union in this exact
      // setup, which cannot be predicted from the plan.
      // So: first delete the directive line and run `npm run build`.
      //   - Build passes  -> leave it deleted. Done.
      //   - Build fails with a type error on this call -> put it back verbatim.
      // Report which of the two happened. Never swap it for `@ts-ignore`
      // (which hides real future errors) and never cast `params` to `any`.
    });
  }

  return (
    {/* Must NOT be a bare <div>: a div's implicit ARIA role is `generic`, and
        `generic` PROHIBITS name computation from aria-label -- several screen
        readers would announce nothing at all. <nav> carries a real landmark
        role that accepts an accessible name. */}
    <nav className="flex items-center gap-1" aria-label={t('language')}>
      {routing.locales.map((locale) => (
        <button
          key={locale}
          type="button"
          disabled={isPending}
          aria-current={locale === activeLocale ? 'true' : undefined}
          onClick={() => switchTo(locale)}
          className={
            locale === activeLocale
              ? 'rounded-md bg-brand-red px-2.5 py-1 text-sm font-semibold text-white disabled:opacity-60'
              : 'rounded-md px-2.5 py-1 text-sm text-ink-muted hover:bg-surface-muted disabled:opacity-60'
          }
        >
          {localeLabels[locale]}
        </button>
      ))}
    </nav>
  );
}
```

- [ ] **Step 3: Create the header**

`src/components/site/Header.tsx`:

```tsx
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/components/brand/Logo';
import { LanguageSwitcher } from './LanguageSwitcher';

export function Header() {
  const t = useTranslations('nav');

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link href="/" className="shrink-0">
          <Logo className="h-10 w-auto" />
        </Link>

        <nav className="flex items-center gap-4 text-sm font-semibold">
          <Link href="/" className="hover:text-brand-red">{t('home')}</Link>
          <Link href="/products" className="hover:text-brand-red">{t('products')}</Link>
          <Link href="/about" className="hover:text-brand-red">{t('about')}</Link>
          <Link href="/contact" className="hover:text-brand-red">{t('contact')}</Link>
        </nav>

        <div className="ms-auto">
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
```

`ms-auto` is the logical equivalent of `ml-auto` and flips correctly in RTL.

- [ ] **Step 4: Create the footer**

`src/components/site/Footer.tsx`:

```tsx
import { useTranslations } from 'next-intl';
import { shop, whatsappLink, telLink, mapsLink } from '@/config/shop';

export function Footer() {
  const t = useTranslations('contact');
  const tf = useTranslations('footer');

  return (
    <footer className="mt-auto bg-brand-black text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3">
        <div>
          <h3 className="text-lg text-brand-red">{shop.name}</h3>
          {/* Latin address inside an RTL block: isolate so punctuation and
              the house number cannot be reordered around the Arabic context. */}
          <p className="mt-2 text-sm text-white/70">
            <bdi dir="ltr">{shop.address.full}</bdi>
          </p>
          <a
            href={mapsLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-sm font-semibold text-brand-red hover:underline"
          >
            {t('directions')}
          </a>
        </div>

        <div className="flex flex-col items-start gap-3">
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md bg-brand-red px-4 py-2 text-sm font-bold"
          >
            {t('whatsapp')}
          </a>
          <a href={telLink()} className="text-sm hover:underline">
            {/* A phone number is an inherently left-to-right entity: `+90` must
                appear at the visual LEFT in every locale. Inside the Arabic RTL
                layout, an un-isolated number run lets the bidi algorithm reorder
                the groups, rendering `+90 534 364 12 80` as `80 12 364 534 90+`.
                <bdi> exists exactly for this -- it isolates the run so its
                direction is pinned regardless of the surrounding text. */}
            {t('call')} — <bdi dir="ltr">{shop.phoneDisplay}</bdi>
          </a>
          {/* Opening hours are unknown and must never be invented. */}
          <p className="text-sm text-white/60">{t('hoursUnknown')}</p>
        </div>

        <div>
          <h3 className="text-lg">{tf('followUs')}</h3>
          <div className="mt-2 flex flex-col gap-1 text-sm">
            <a href={shop.social.facebook} target="_blank" rel="noopener noreferrer" className="hover:underline">
              Facebook
            </a>
            <a href={shop.social.tiktok} target="_blank" rel="noopener noreferrer" className="hover:underline">
              TikTok
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        <bdi dir="ltr">© {new Date().getFullYear()} {shop.name}</bdi> —{' '}
        {tf('rights')}
      </div>
    </footer>
  );
}
```

- [ ] **Step 5: Wire them into the site layout**

Replace `src/app/(public)/[locale]/(site)/layout.tsx`:

```tsx
import { Header } from '@/components/site/Header';
import { Footer } from '@/components/site/Footer';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}
```

- [ ] **Step 6: Verify manually in all three locales**

```bash
npm run dev
```

Open `/ar`, `/tr`, `/en`. Confirm: on `/ar` the logo sits on the right and the language switcher on the left (mirrored versus `/tr`); the switcher marks the active locale; clicking a locale keeps you on the same page; the footer shows the "confirm our hours" line and never a time.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add header with language switcher, wordmark, and footer"
```

---

### Task 8: Playwright smoke tests for locale routing and RTL

**Files:**
- Create: `playwright.config.ts`, `e2e/locale-routing.spec.ts`
- Modify: `package.json` (add `test:e2e` script)

**Interfaces:**
- Consumes: the running dev server and all routes from Tasks 5–7
- Produces: `npm run test:e2e`

- [ ] **Step 1: Install Playwright**

```bash
export PATH="/opt/homebrew/bin:$PATH"
npm install -D @playwright/test@1
npx playwright install chromium
```

- [ ] **Step 2: Configure Playwright**

Create `playwright.config.ts`:

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000/ar',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
```

Add to `package.json` scripts:

```json
    "test:e2e": "playwright test"
```

- [ ] **Step 3: Write the failing tests**

Create `e2e/locale-routing.spec.ts`:

```typescript
import { test, expect } from '@playwright/test';

test('the root redirects to the Arabic default locale', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/ar$/);
});

test('Arabic renders right-to-left', async ({ page }) => {
  await page.goto('/ar');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('dir', 'rtl');
  await expect(html).toHaveAttribute('lang', 'ar');
});

test('Turkish and English render left-to-right', async ({ page }) => {
  for (const locale of ['tr', 'en']) {
    await page.goto(`/${locale}`);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
  }
});

test('the catalog slug is localized per locale', async ({ page }) => {
  await page.goto('/tr');
  await page.getByRole('link', { name: 'Ürünler' }).click();
  await expect(page).toHaveURL(/\/tr\/urunler$/);
});

test('switching language keeps you on the same page', async ({ page }) => {
  await page.goto('/tr/hakkimizda');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/about$/);
});

test('Turkish special characters survive rendering', async ({ page }) => {
  await page.goto('/tr');
  await expect(page.getByRole('link', { name: 'İletişim' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Hakkımızda' })).toBeVisible();
});

test('the site never states opening hours', async ({ page }) => {
  for (const locale of ['ar', 'tr', 'en']) {
    await page.goto(`/${locale}`);
    const body = await page.locator('body').innerText();
    expect(body).not.toMatch(/\d{1,2}[:.]\d{2}\s*[-–]\s*\d{1,2}[:.]\d{2}/);
  }
});

// The header logo is an inline SVG carrying role="img" + aria-label. That is
// spec-correct, but SVG accessible names are historically the least reliably
// exposed kind, and this is the site's "go home" control. Assert it rather
// than assume it.
test('the header logo link exposes an accessible name', async ({ page }) => {
  await page.goto('/ar');
  await expect(
    page.getByRole('link', { name: 'OMA Oto Aksesuar' }).first(),
  ).toBeVisible();
});

test('the phone number is bidi-isolated so it reads left-to-right in Arabic', async ({ page }) => {
  await page.goto('/ar');
  const bdi = page.locator('a[href^="tel:"] bdi');
  await expect(bdi).toHaveAttribute('dir', 'ltr');
  await expect(bdi).toHaveText('+90 534 364 12 80');
});

test('the language switcher is a labelled landmark', async ({ page }) => {
  await page.goto('/ar');
  await expect(page.getByRole('navigation', { name: 'اللغة' })).toBeVisible();
});

test('the dashboard is not locale-prefixed and is noindex', async ({ page }) => {
  const response = await page.goto('/dashboard');
  expect(response?.url()).toContain('/dashboard');
  expect(response?.url()).not.toMatch(/\/(ar|tr|en)\//);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/,
  );
});
```

- [ ] **Step 4: Run the tests**

```bash
npm run test:e2e
```

Expected: the `/about` and `/products` link tests fail, because Task 6 only created the home page. Create minimal placeholder pages so the routes resolve — these are replaced with real content in Phase 3:

```bash
mkdir -p "src/app/(public)/[locale]/(site)/products" \
         "src/app/(public)/[locale]/(site)/about" \
         "src/app/(public)/[locale]/(site)/contact"
```

`src/app/(public)/[locale]/(site)/products/page.tsx`:

```tsx
import { useTranslations } from 'next-intl';

export default function ProductsPage() {
  const t = useTranslations('nav');
  return <main className="mx-auto max-w-6xl px-4 py-12"><h1 className="text-3xl">{t('products')}</h1></main>;
}
```

`src/app/(public)/[locale]/(site)/about/page.tsx`:

```tsx
import { useTranslations } from 'next-intl';

export default function AboutPage() {
  const t = useTranslations('nav');
  return <main className="mx-auto max-w-6xl px-4 py-12"><h1 className="text-3xl">{t('about')}</h1></main>;
}
```

`src/app/(public)/[locale]/(site)/contact/page.tsx`:

```tsx
import { useTranslations } from 'next-intl';

export default function ContactPage() {
  const t = useTranslations('nav');
  return <main className="mx-auto max-w-6xl px-4 py-12"><h1 className="text-3xl">{t('contact')}</h1></main>;
}
```

Note: the folder names are the *internal* paths. next-intl rewrites the localized slugs (`/tr/urunler`) onto them, so the directories stay in English.

- [ ] **Step 5: Re-run until all tests pass**

```bash
npm run test:e2e
```

Expected: 11 passed.

- [ ] **Step 6: Add a guard that locale routes stay statically prerendered**

next-intl silently degrades a route to dynamic rendering if a page in the
`[locale]` segment calls a next-intl API without first calling
`setRequestLocale(locale)`. There is no build error, no failing test, and no
runtime error — the only symptom is a `ƒ` instead of `●` in the `next build`
route table. SEO is this project's top priority and every later phase adds more
pages, so this needs a machine check rather than a human remembering to squint
at the table.

Create `scripts/check-static-locales.mjs`:

```javascript
// Fails if any /[locale] route lost static prerendering.
// Run AFTER `next build` -- it parses that build's own route table.
import { execSync } from 'node:child_process';

const out = execSync('npx next build', { encoding: 'utf8' });

const localeLines = out
  .split('\n')
  .filter((line) => /\/(ar|tr|en)\b/.test(line));

if (localeLines.length === 0) {
  console.error('FAIL: no /ar, /tr or /en routes found in the build output.');
  console.error(out);
  process.exit(1);
}

const dynamic = localeLines.filter((line) => line.includes('ƒ'));

if (dynamic.length > 0) {
  console.error(
    'FAIL: these locale routes are dynamic (ƒ) but must be static (●).\n' +
      'A page in the [locale] segment is probably missing setRequestLocale(locale).\n',
  );
  for (const line of dynamic) console.error('  ' + line.trim());
  process.exit(1);
}

console.log(`OK: ${localeLines.length} locale routes are statically prerendered.`);
for (const line of localeLines) console.log('  ' + line.trim());
```

Add to `package.json` scripts:

```json
    "verify:static": "node scripts/check-static-locales.mjs"
```

- [ ] **Step 7: Prove the guard actually fails when it should**

A guard nobody has watched fail is a guard nobody has tested. Temporarily delete
the `setRequestLocale(locale)` call from
`src/app/(public)/[locale]/(site)/page.tsx`, run `npm run verify:static`, and
confirm it **exits non-zero** and names the dynamic route. Then restore the call
and confirm it passes. Paste both outputs.

- [ ] **Step 8: Run the full check**

```bash
npm test && npm run verify:static && npm run test:e2e
```

Expected: unit tests pass, every locale route reports static, e2e passes.
(`verify:static` runs `next build` itself, so a separate `npm run build` is
redundant here.)

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "test: add Playwright smoke tests and a static-rendering guard"
```

---

## Phase 1 Done When

- `npm test`, `npm run verify:static`, and `npm run test:e2e` all pass.
- No `/ar`, `/tr` or `/en` route is dynamic (ƒ) in the build route table.
- `/ar`, `/tr`, `/en` render with correct `lang` and `dir`, and `/` routes by
  the visitor's browser language: a Turkish browser lands on `/tr`, an
  English one on `/en`, anything else falls back to `/ar` (the shop owner's
  decision, commit `59c7789`).
- Localized slugs resolve (`/tr/urunler`, `/en/products`, `/ar/montajat`).
- Switching language preserves the current page.
- Turkish `ı ş ğ İ ü` render in Changa/Cairo, not a fallback face.
- `public/brand/logo.png` is transparent; the original `logo .jpg` is unmodified at the project root.
- `/dashboard` is reachable, unprefixed, and `noindex`.
- No opening hours appear anywhere.
- No secrets are tracked in git.
