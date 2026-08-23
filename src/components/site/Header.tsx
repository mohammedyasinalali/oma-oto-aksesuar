import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/components/brand/Logo';
import { LanguageSwitcher } from './LanguageSwitcher';

export function Header() {
  const t = useTranslations('nav');

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link href="/" className="shrink-0">
          <Logo className="h-10 w-auto" />
        </Link>

        <nav className="flex items-center gap-4 text-sm font-semibold">
          <Link href="/" className="hover:text-brand-red">{t('home')}</Link>
          <Link href="/products" className="hover:text-brand-red">{t('products')}</Link>
          <Link href="/about" className="hover:text-brand-red">{t('about')}</Link>
          <Link href="/contact" className="hover:text-brand-red">{t('contact')}</Link>
        </nav>

        <div className="ms-auto">
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
