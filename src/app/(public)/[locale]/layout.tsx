import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing, localeDirection, type Locale } from '@/i18n/routing';
import { getPathname } from '@/i18n/navigation';
import { fontHeading, fontBody } from '@/lib/fonts';
import { getSiteUrl } from '@/lib/site-url';
import '../../globals.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Same static-rendering requirement as the page body below: generateMetadata
  // runs in the same request-locale scope and needs its own call.
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'meta' });
  const siteUrl = getSiteUrl();

  // hreflang alternates for the three locale homepages, plus x-default
  // pointing at Arabic (the site's default locale). The full per-page
  // canonical/hreflang audit is Phase 3 groundwork; this gives every page
  // in the shell a real <title>, description and hreflang set today.
  const languages: Record<string, string> = {};
  for (const l of routing.locales) {
    languages[l] = `${siteUrl}${getPathname({ locale: l, href: '/' })}`;
  }
  languages['x-default'] = `${siteUrl}${getPathname({ locale: routing.defaultLocale, href: '/' })}`;

  return {
    metadataBase: new URL(siteUrl),
    title: t('title'),
    description: t('description'),
    alternates: { languages },
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Enables static rendering: without this, next-intl's requestLocale is only
  // known at request time and Next.js falls back to dynamic (ƒ) rendering for
  // every locale, even though generateStaticParams lists them all.
  setRequestLocale(locale);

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
