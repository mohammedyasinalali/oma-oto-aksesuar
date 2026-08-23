'use client';

import { useParams } from 'next/navigation';
import { useTransition } from 'react';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing, localeLabels, type Locale } from '@/i18n/routing';
import { useLocale, useTranslations } from 'next-intl';

export function LanguageSwitcher() {
  const t = useTranslations('common');
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const activeLocale = useLocale();
  const [isPending, startTransition] = useTransition();

  function switchTo(nextLocale: Locale) {
    startTransition(() => {
      router.replace(
        // @ts-expect-error -- params carries the dynamic segments for the
        // current route; next-intl cannot statically prove they match.
        { pathname, params },
        { locale: nextLocale },
      );
    });
  }

  return (
    /* Must NOT be a bare <div>: a div's implicit ARIA role is `generic`, and
       `generic` PROHIBITS name computation from aria-label -- several screen
       readers would announce nothing at all. <nav> carries a real landmark
       role that accepts an accessible name. */
    <nav className="flex items-center gap-1" aria-label={t('language')}>
      {routing.locales.map((locale) => (
        <button
          key={locale}
          type="button"
          disabled={isPending}
          aria-current={locale === activeLocale ? 'true' : undefined}
          onClick={() => switchTo(locale)}
          className={
            locale === activeLocale
              ? 'rounded-md bg-brand-red px-2.5 py-1 text-sm font-semibold text-white disabled:opacity-60'
              : 'rounded-md px-2.5 py-1 text-sm text-ink-muted hover:bg-surface-muted disabled:opacity-60'
          }
        >
          {localeLabels[locale]}
        </button>
      ))}
    </nav>
  );
}
