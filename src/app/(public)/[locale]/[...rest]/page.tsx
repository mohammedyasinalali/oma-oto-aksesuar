import { notFound } from 'next/navigation';

// Catch-all for any path under a locale prefix that doesn't match a real
// page (mistyped or stale URLs -- e.g. a stale product SKU pasted into
// WhatsApp). Next.js only falls back to the nearest not-found.tsx boundary
// for a URL it cannot match at all if something in that part of the tree
// explicitly calls notFound() during render; without this catch-all,
// `/ar/bogus-page` never reaches `../not-found.tsx` and instead gets the
// unstyled, unlocalized global Next.js 404. This route can never be
// statically prerendered (its whole purpose is to match paths that are not
// known in advance), so it is intentionally excluded from the
// static-rendering guard's expected route count -- see
// scripts/check-static-locales.mjs.
export default function CatchAll(): never {
  notFound();
}
