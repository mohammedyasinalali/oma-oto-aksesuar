import { describe, it, expect } from 'vitest';
import { shop, whatsappLink, telLink, mapsLink } from './shop';

describe('shop config', () => {
  it('stores the phone number in E.164 form', () => {
    expect(shop.phoneE164).toBe('+905343641280');
  });

  // Walks the WHOLE object graph, not just top-level keys. The constraint is
  // "no opening-hours field of any kind, anywhere" -- a shallow check for two
  // literal spellings would miss shop.address.hours, `businessHours`,
  // `schedule`, `workingHours`, or `availability`.
  it('never exposes opening hours anywhere in the object graph', () => {
    const keys: string[] = [];
    const walk = (value: unknown) => {
      if (value && typeof value === 'object') {
        for (const [key, child] of Object.entries(value)) {
          keys.push(key);
          walk(child);
        }
      }
    };
    walk(shop);

    const offenders = keys.filter((k) => /hour|schedule|open|availab/i.test(k));
    expect(offenders).toEqual([]);
  });

  it('is frozen at runtime, not merely readonly in the type system', () => {
    expect(Object.isFrozen(shop)).toBe(true);
    expect(Object.isFrozen(shop.address)).toBe(true);
    expect(Object.isFrozen(shop.social)).toBe(true);
  });
});

describe('whatsappLink', () => {
  it('builds a bare wa.me link with digits only, no plus sign', () => {
    expect(whatsappLink()).toBe('https://wa.me/905343641280');
  });

  it('URL-encodes an Arabic message into the text parameter', () => {
    const link = whatsappLink('مرحبا OMA-KLF-0123');
    expect(link.startsWith('https://wa.me/905343641280?text=')).toBe(true);
    expect(link).toContain(encodeURIComponent('مرحبا OMA-KLF-0123'));
    expect(link).not.toContain(' ');
  });

  it('omits the text parameter for an empty message', () => {
    expect(whatsappLink('')).toBe('https://wa.me/905343641280');
  });
});

describe('telLink', () => {
  it('keeps the plus sign for tel: URIs', () => {
    expect(telLink()).toBe('tel:+905343641280');
  });
});

describe('mapsLink', () => {
  it('points at Google Maps search with the encoded address', () => {
    const link = mapsLink();
    expect(link.startsWith('https://www.google.com/maps/search/?api=1&query=')).toBe(true);
    expect(link).not.toContain(' ');
  });
});
