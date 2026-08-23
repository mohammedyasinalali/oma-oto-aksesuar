export const shop = {
  name: 'OMA Oto Aksesuar',
  phoneE164: '+905343641280',
  phoneDisplay: '+90 534 364 12 80',
  address: {
    street: 'Aydınlar Mah., 03073 Nolu Cad. No:17H',
    district: 'Şehitkamil',
    city: 'Gaziantep',
    country: 'TR',
    full: 'Aydınlar Mah., 03073 Nolu Cad. No:17H, Şehitkamil / Gaziantep',
  },
  social: {
    facebook:
      'https://www.facebook.com/p/OMA-oto-aksesuar-لزينة-واكسسوار-السيارات-OMA-100063541012561/',
    tiktok: 'https://www.tiktok.com/@omaotoaksesuar',
  },
} as const;

/** wa.me requires digits only — a leading '+' produces a broken link. */
export function whatsappLink(message?: string): string {
  const digits = shop.phoneE164.replace(/\D/g, '');
  const base = `https://wa.me/${digits}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

/** tel: keeps the '+' so the dialer knows it is international. */
export function telLink(): string {
  return `tel:${shop.phoneE164}`;
}

export function mapsLink(): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${shop.name}, ${shop.address.full}`,
  )}`;
}
