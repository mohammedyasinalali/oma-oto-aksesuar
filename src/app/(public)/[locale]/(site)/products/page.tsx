import { use } from 'react';
import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';

type Props = { params: Promise<{ locale: string }> };

export default function ProductsPage({ params }: Props) {
  const { locale } = use(params);
  // Required for static rendering: without it this page resolves its locale at
  // request time and Next falls back to dynamic (f) rendering for the segment.
  setRequestLocale(locale);

  const t = useTranslations('nav');
  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-3xl">{t('products')}</h1>
    </main>
  );
}
