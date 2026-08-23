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
