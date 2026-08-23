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
          <p className="mt-2 text-sm text-white/70">{shop.address.full}</p>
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
            {t('call')} — {shop.phoneDisplay}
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
        © {new Date().getFullYear()} {shop.name} — {tf('rights')}
      </div>
    </footer>
  );
}
