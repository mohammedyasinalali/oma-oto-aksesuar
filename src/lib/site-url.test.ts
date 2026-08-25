import { describe, it, expect } from 'vitest';
import { getSiteUrl } from './site-url';

describe('getSiteUrl', () => {
  it('prefers NEXT_PUBLIC_SITE_URL when set', () => {
    expect(getSiteUrl({ NEXT_PUBLIC_SITE_URL: 'https://omaoto.com' }))
      .toBe('https://omaoto.com');
  });

  it('strips a trailing slash so callers can concatenate paths safely', () => {
    expect(getSiteUrl({ NEXT_PUBLIC_SITE_URL: 'https://omaoto.com/' }))
      .toBe('https://omaoto.com');
  });

  it('falls back to the Vercel deployment URL with an https scheme', () => {
    expect(getSiteUrl({ VERCEL_URL: 'oma-abc123.vercel.app' }))
      .toBe('https://oma-abc123.vercel.app');
  });

  it('falls back to localhost when nothing is configured', () => {
    expect(getSiteUrl({})).toBe('http://localhost:3000');
  });
});
