import { test, expect } from '@playwright/test';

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
