import { use } from 'react';
import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';

type Props = { params: Promise<{ locale: string }> };

export default function HomePage({ params }: Props) {
  const { locale } = use(params);
  // Required for static rendering: without it this page resolves its locale at
  // request time and Next falls back to dynamic (f) rendering for the segment.
  setRequestLocale(locale);

  const t = useTranslations('common');
  return (
    <main className="mx-auto max-w-5xl px-4 py-16">
      <h1 className="text-4xl text-brand-red">{t('shopName')}</h1>
      <p className="mt-4 text-ink-muted">{t('tagline')}</p>
    </main>
  );
}
