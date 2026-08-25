import { useTranslations } from 'next-intl';
import { shop, whatsappLink, telLink, mapsLink } from '@/config/shop';

export function Footer() {
  const t = useTranslations('contact');
  const tf = useTranslations('footer');

  return (
    <footer className="mt-auto bg-brand-black text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3">
        <div>
          <h3 className="text-lg text-brand-red">{shop.name}</h3>
          {/* Latin address inside an RTL block: isolate so punctuation and
              the house number cannot be reordered around the Arabic context. */}
          <p className="mt-2 text-sm text-white/70">
            <bdi dir="ltr">{shop.address.full}</bdi>
          </p>
          <a
            href={mapsLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-sm font-semibold text-brand-red hover:underline"
          >
            {t('directions')}
          </a>
        </div>

        <div className="flex flex-col items-start gap-3">
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md bg-brand-red px-4 py-2 text-sm font-bold"
          >
            {t('whatsapp')}
          </a>
          <a href={telLink()} className="text-sm hover:underline">
            {/* A phone number is an inherently left-to-right entity: `+90` must
                appear at the visual LEFT in every locale. Inside the Arabic RTL
                layout, an un-isolated number run lets the bidi algorithm reorder
                the groups, rendering `+90 534 364 12 80` as `80 12 364 534 90+`.
                <bdi> exists exactly for this -- it isolates the run so its
                direction is pinned regardless of the surrounding text. */}
            {t('call')} — <bdi dir="ltr">{shop.phoneDisplay}</bdi>
          </a>
          {/* Opening hours are unknown and must never be invented. */}
          <p className="text-sm text-white/60">{t('hoursUnknown')}</p>
        </div>

        <div>
          <h3 className="text-lg">{tf('followUs')}</h3>
          <div className="mt-2 flex flex-col gap-1 text-sm">
            <a href={shop.social.facebook} target="_blank" rel="noopener noreferrer" className="hover:underline">
              Facebook
            </a>
            <a href={shop.social.tiktok} target="_blank" rel="noopener noreferrer" className="hover:underline">
              TikTok
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        <bdi dir="ltr">© {new Date().getFullYear()} {shop.name}</bdi> —{' '}
        {tf('rights')}
      </div>
    </footer>
  );
}
