import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['ar', 'tr', 'en'],
  defaultLocale: 'ar',
  localePrefix: 'always',
  // next-intl defaults to negotiating the locale from the `accept-language`
  // header when a visitor has no locale cookie yet. That silently overrides
  // `defaultLocale` for anyone whose browser prefers en/tr -- found via the
  // Task 8 e2e suite, where Chromium's default `en-US` header sent first-time
  // visitors to /en instead of the required /ar. defaultLocale is an explicit
  // product decision here (see routing.test.ts), not just a negotiation
  // fallback, so detection is disabled and it always wins for new visitors.
  localeDetection: false,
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
