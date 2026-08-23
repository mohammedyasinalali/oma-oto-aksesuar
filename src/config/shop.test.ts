import { describe, it, expect } from 'vitest';
import { shop, whatsappLink, telLink, mapsLink } from './shop';

describe('shop config', () => {
  it('stores the phone number in E.164 form', () => {
    expect(shop.phoneE164).toBe('+905343641280');
  });

  it('never exposes opening hours', () => {
    expect(Object.keys(shop)).not.toContain('openingHours');
    expect(Object.keys(shop)).not.toContain('hours');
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
