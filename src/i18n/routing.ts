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
