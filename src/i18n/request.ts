import { getRequestConfig } from 'next-intl/server';
import { hasLocale } from 'next-intl';
import { routing } from './routing';

// next-intl's docs show a newer `next/root-params` idiom, but in Next 16.3.2
// that API sits behind `experimental.rootParams` (verified 2026-08-23: the key
// lives in the experimental block of next/dist/server/config-schema.js). This
// is a real business's production site, so we use next-intl 4's stable
// `requestLocale` instead. It is equivalent for our purposes.
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
