import { test, expect } from '@playwright/test';

// Regression test for the header horizontal-overflow bug: the header packed
// the logo, four nav links and a three-button language switcher into one
// non-wrapping flex row with no breakpoint, causing ~200px of sideways
// scroll on every route in every locale on a phone. This shop's customers
// arrive from WhatsApp links and a QR sticker in the shop, so mobile is the
// primary surface. Runs on the `mobile-chromium` project (see
// playwright.config.ts) but the assertion holds at any viewport width, so it
// also guards the desktop project.
for (const locale of ['ar', 'tr', 'en']) {
  test(`the page never scrolls horizontally on /${locale}`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
}
