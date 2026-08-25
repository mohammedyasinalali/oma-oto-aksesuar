import { setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/site/Header';
import { Footer } from '@/components/site/Footer';

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function SiteLayout({ children, params }: Props) {
  const { locale } = await params;
  // Required for static rendering: Header and Footer call useTranslations as
  // Server Components. Even though the parent [locale]/layout.tsx already
  // calls setRequestLocale, next-intl requires every segment that reads
  // translations to call it again, or the segment (and the whole route)
  // falls back to dynamic (ƒ) rendering.
  setRequestLocale(locale);

  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}
