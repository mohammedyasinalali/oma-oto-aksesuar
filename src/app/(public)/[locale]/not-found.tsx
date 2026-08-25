import { useTranslations } from 'next-intl';
import { Header } from '@/components/site/Header';
import { Footer } from '@/components/site/Footer';
import { Link } from '@/i18n/navigation';

// This sits alongside (not inside) the `(site)` route group, so it does not
// automatically inherit Header/Footer from `(site)/layout.tsx` -- it renders
// them itself. It DOES render as a descendant of `[locale]/layout.tsx`
// (which already resolved `lang`/`dir` and called `setRequestLocale` for the
// matched locale segment), so a mistyped or stale path like `/ar/bogus-sku`
// still gets a branded, localized page instead of the unstyled English
// Next.js default -- important once Phase 2 SKU links get pasted into
// WhatsApp and start going stale.
export default function LocaleNotFound() {
  const t = useTranslations('notFound');

  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="mx-auto flex max-w-6xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <h1 className="text-3xl text-brand-red">{t('title')}</h1>
        <p className="mt-4 text-ink-muted">{t('message')}</p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-md bg-brand-red px-4 py-2 text-sm font-bold text-white hover:opacity-90"
        >
          {t('backHome')}
        </Link>
      </main>
      <Footer />
    </div>
  );
}
