import { test, expect } from '@playwright/test';
import { shop } from '@/config/shop';

// The shop owner's decision: a first-time visitor is routed by their browser's
// language, falling back to Arabic. Each case needs its own context so no
// NEXT_LOCALE cookie carries over from a previous test.
test('a first-time visitor with a Turkish browser lands on /tr', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'tr-TR' });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page).toHaveURL(/\/tr$/);
  await context.close();
});

test('a first-time visitor with an English browser lands on /en', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'en-US' });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page).toHaveURL(/\/en$/);
  await context.close();
});

test('a first-time visitor with an unsupported language falls back to Arabic', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'fr-FR' });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page).toHaveURL(/\/ar$/);
  await context.close();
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

// The previous test only checks that the glyphs are present in the DOM,
// which passes identically whether Changa actually loaded or the browser
// silently fell back to a system font -- a fallback face can still render
// ı ş ğ İ ü correctly, it just isn't the branded typeface the plan requires.
// This test distinguishes the two cases: it waits for font loading to
// settle (`document.fonts.ready`), reads the *first* family in the computed
// font-family stack (globals.css puts `var(--font-heading-face)` first,
// ahead of next/font's fallback and `system-ui`), and confirms both that
// it isn't the generic fallback and that the browser has actually loaded a
// face by that name.
test('the Turkish heading renders in the Changa font, not a system fallback', async ({ page }) => {
  await page.goto('/tr');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toBeVisible();

  const { firstFamily, loaded } = await heading.evaluate(async (el) => {
    await document.fonts.ready;
    const family = getComputedStyle(el).fontFamily;
    const firstFamily = family.split(',')[0].trim().replace(/^["']|["']$/g, '');
    return { firstFamily, loaded: document.fonts.check(`16px "${firstFamily}"`) };
  });

  expect(firstFamily.toLowerCase()).not.toBe('system-ui');
  expect(firstFamily.toLowerCase()).toContain('changa');
  expect(loaded).toBe(true);
});

// The shop's real opening hours are genuinely unknown and must never be
// invented anywhere on the site, so this check is deliberately broad rather
// than matching only one shape. It catches clock ranges (24h or AM/PM, with
// a dash or a word like "to"/"ile"/"حتى" as the separator), bare hour ranges
// like "9-18", and day-name ranges in all three languages like
// "Pazartesi-Cumartesi" or "Monday-Saturday" -- while staying narrow enough
// not to trip on the address ("No:17H", "03073"), the phone number, or the
// copyright year (verified against the current pages below).
const CLOCK_TIME = String.raw`\d{1,2}[:.]\d{2}\s*(?:AM|PM|am|pm)?`;
const BARE_HOUR = String.raw`(?:[01]?\d|2[0-3])`;
const RANGE_SEP = String.raw`\s*(?:-|–|to|ile|arası|حتى|إلى)\s*`;
const DAY_NAMES = [
  // English
  'Mon(?:day)?',
  'Tue(?:sday)?',
  'Wed(?:nesday)?',
  'Thu(?:rsday)?',
  'Fri(?:day)?',
  'Sat(?:urday)?',
  'Sun(?:day)?',
  // Turkish
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
  // Arabic
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
  'الأحد',
].join('|');

const OPENING_HOURS_PATTERNS = [
  new RegExp(`${CLOCK_TIME}${RANGE_SEP}${CLOCK_TIME}`),
  new RegExp(
    `\\b${BARE_HOUR}\\s*(?:AM|PM|am|pm)${RANGE_SEP}${BARE_HOUR}\\s*(?:AM|PM|am|pm)`,
  ),
  new RegExp(`\\b${BARE_HOUR}${RANGE_SEP}${BARE_HOUR}\\b`),
  new RegExp(`(?:${DAY_NAMES})${RANGE_SEP}(?:${DAY_NAMES})`),
];

test('the site never states opening hours', async ({ page }) => {
  for (const locale of ['ar', 'tr', 'en']) {
    await page.goto(`/${locale}`);
    const body = await page.locator('body').innerText();
    for (const pattern of OPENING_HOURS_PATTERNS) {
      expect(body).not.toMatch(pattern);
    }
  }
});

// The header logo is a next/image with a plain `alt`, wrapped in the "go
// home" link. An <img alt> gives a reliable accessible name, but it is still
// the site's primary home-navigation control, so assert the name is actually
// exposed rather than assume it.
test('the header logo link exposes an accessible name', async ({ page }) => {
  await page.goto('/ar');
  await expect(
    page.getByRole('link', { name: shop.name }).first(),
  ).toBeVisible();
});

test('the phone number is bidi-isolated so it reads left-to-right in Arabic', async ({ page }) => {
  await page.goto('/ar');
  const bdi = page.locator('a[href^="tel:"] bdi');
  await expect(bdi).toHaveAttribute('dir', 'ltr');
  await expect(bdi).toHaveText(shop.phoneDisplay);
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
