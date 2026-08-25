import { Changa, Cairo } from 'next/font/google';

// 'latin-ext' is REQUIRED, not optional: Turkish ş Ş ğ Ğ İ live in the
// latin-ext subset (U+0100-02BA). Dropping it silently falls back to a
// system font for those glyphs only, which looks broken mid-word.
// Verified against fonts.googleapis.com CSS on 2026-08-23.
// Changa and Cairo are BOTH variable fonts (their Google CSS declares
// `font-weight: 400 700`). next/font/google throws if you pass a `weight`
// array for a variable font -- omit it and the whole axis is available.
export const fontHeading = Changa({
  subsets: ['arabic', 'latin', 'latin-ext'],
  variable: '--font-heading-face',
  display: 'swap',
});

export const fontBody = Cairo({
  subsets: ['arabic', 'latin', 'latin-ext'],
  variable: '--font-body-face',
  display: 'swap',
});
