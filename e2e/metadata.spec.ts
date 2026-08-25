import { test, expect } from '@playwright/test';

// Regression test for the missing-metadata gap: no public page had a
// <title> or <meta name="description">, and the getSiteUrl() helper had no
// call sites. generateMetadata in src/app/(public)/[locale]/layout.tsx now
// supplies both plus alternates.languages (hreflang) for all three locales.
for (const locale of ['ar', 'tr', 'en']) {
  test(`/${locale} has a non-empty title, description and hreflang for every locale`, async ({ page }) => {
    await page.goto(`/${locale}`);

    await expect(page).toHaveTitle(/.+/);

    const description = page.locator('meta[name="description"]');
    await expect(description).toHaveCount(1);
    const content = await description.getAttribute('content');
    expect(content?.trim().length).toBeGreaterThan(0);

    for (const hreflang of ['ar', 'tr', 'en', 'x-default']) {
      await expect(
        page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`),
      ).toHaveCount(1);
    }
  });
}
