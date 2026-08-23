// Fails if any /[locale] route lost static prerendering.
// Run AFTER `next build` -- it parses that build's own route table.
import { execSync } from 'node:child_process';

const out = execSync('npx next build', { encoding: 'utf8' });

const localeLines = out
  .split('\n')
  .filter((line) => /\/(ar|tr|en)\b/.test(line));

// When every setRequestLocale caller along a route's render chain is missing
// (not just one), Next does not print per-locale `ƒ /ar` lines at all -- it
// collapses the whole segment to a single unexpanded template line such as
// `ƒ /[locale]` or `ƒ /[locale]/about`, which contains no "ar"/"tr"/"en"
// substring. That line would silently slip past a check that only greps for
// locale substrings, so it is matched separately here.
const collapsedDynamicLines = out
  .split('\n')
  .filter((line) => line.includes('[locale]') && line.includes('ƒ'));

if (localeLines.length === 0 && collapsedDynamicLines.length === 0) {
  console.error('FAIL: no /ar, /tr or /en routes found in the build output.');
  console.error(out);
  process.exit(1);
}

const dynamic = localeLines.filter((line) => line.includes('ƒ'));

if (dynamic.length > 0 || collapsedDynamicLines.length > 0) {
  console.error(
    'FAIL: these locale routes are dynamic (ƒ) but must be static (●).\n' +
      'A page (or a layout) in the [locale] segment is probably missing setRequestLocale(locale).\n',
  );
  for (const line of dynamic) console.error('  ' + line.trim());
  for (const line of collapsedDynamicLines) console.error('  ' + line.trim());
  process.exit(1);
}

console.log(`OK: ${localeLines.length} locale routes are statically prerendered.`);
for (const line of localeLines) console.log('  ' + line.trim());
