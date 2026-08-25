import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/components/brand/Logo';
import { LanguageSwitcher } from './LanguageSwitcher';

export function Header() {
  const t = useTranslations('nav');

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-white/95 backdrop-blur">
      {/* Below `sm` the row wraps to two lines (logo + switcher, then nav)
          instead of overflowing horizontally. At `sm` and up the `order-*`
          utilities restore the original single-row logo / nav / switcher
          layout. No JS, no new client component -- just Tailwind
          responsive prefixes, matching the Footer's `sm:grid-cols-3`. */}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <Link href="/" className="order-1 shrink-0">
          <Logo className="h-10 w-auto" />
        </Link>

        <nav className="order-3 flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm font-semibold sm:order-2 sm:w-auto sm:justify-start">
          <Link href="/" className="hover:text-brand-red">{t('home')}</Link>
          <Link href="/products" className="hover:text-brand-red">{t('products')}</Link>
          <Link href="/about" className="hover:text-brand-red">{t('about')}</Link>
          <Link href="/contact" className="hover:text-brand-red">{t('contact')}</Link>
        </nav>

        <div className="order-2 ms-auto sm:order-3">
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
