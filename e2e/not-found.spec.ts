import { test, expect } from '@playwright/test';

// Regression test for the unstyled default 404: before this, a mistyped or
// stale path under a locale prefix (e.g. a stale product SKU pasted into
// WhatsApp -- see [locale]/[...rest]/page.tsx) fell through to the raw
// Next.js default 404, in English only, with no lang/dir and no way back to
// the site.
const cases: Array<{
  locale: 'ar' | 'tr' | 'en';
  dir: 'rtl' | 'ltr';
  backHome: string;
}> = [
  { locale: 'ar', dir: 'rtl', backHome: 'العودة للرئيسية' },
  { locale: 'tr', dir: 'ltr', backHome: 'Ana Sayfaya Dön' },
  { locale: 'en', dir: 'ltr', backHome: 'Back to Home' },
];

for (const { locale, dir, backHome } of cases) {
  test(`a bad path under /${locale} returns a localized, branded 404`, async ({ page }) => {
    const response = await page.goto(`/${locale}/this-page-does-not-exist`);
    expect(response?.status()).toBe(404);

    const html = page.locator('html');
    await expect(html).toHaveAttribute('lang', locale);
    await expect(html).toHaveAttribute('dir', dir);

    // Branded: the site header (with its accessible-name logo link) is
    // present, not the bare Next.js error page.
    await expect(page.locator('header')).toBeVisible();

    // A way back to the site, in the visitor's own language.
    await expect(page.getByRole('link', { name: backHome })).toHaveAttribute(
      'href',
      `/${locale}`,
    );
  });
}
