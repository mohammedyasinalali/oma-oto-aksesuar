// Fails if any /[locale] route lost static prerendering.
// Run AFTER `next build` -- it parses that build's own route table.
import { execSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { routing } from '../src/i18n/routing.ts';

const LOCALE_SEGMENT_DIR = fileURLToPath(
  new URL('../src/app/(public)/[locale]', import.meta.url),
);

// Matches a catch-all (or optional catch-all) segment directory, e.g.
// `[...rest]` or `[[...rest]]`. Such a route matches arbitrary, unbounded
// paths by design (see [locale]/[...rest]/page.tsx, which exists only to
// call notFound() and render the localized 404), so it can never be
// statically prerendered and is deliberately excluded from the count below
// -- its dynamism is intentional, not a regression this guard should flag.
const CATCH_ALL_SEGMENT = /^\[\.\.\..+\]$|^\[\[\.\.\..+\]\]$/;

/** Recursively counts `page.tsx` files under the [locale] segment. */
function countPageFiles(dir) {
  let count = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && CATCH_ALL_SEGMENT.test(entry.name)) {
      continue;
    }
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      count += countPageFiles(full);
    } else if (entry.name === 'page.tsx') {
      count += 1;
    }
  }
  return count;
}

/**
 * Pure evaluation of a `next build` route-table dump against the expected
 * static-route count. Exported (rather than inlined in main()) so it can be
 * exercised directly with fabricated build output -- including output whose
 * glyphs don't match what this script expects -- without having to run a
 * real `next build` to prove the guard's own failure modes.
 */
export function evaluateBuildOutput(out, expectedStaticCount) {
  // Catch-all routes (e.g. `/[locale]/[...rest]`, which exists only to call
  // notFound() and render the localized 404 -- see
  // src/app/(public)/[locale]/[...rest]/page.tsx) match arbitrary, unbounded
  // paths and so can never carry the static (●) marker. That dynamism is
  // intentional, not a regression, so their route-table lines are excluded
  // from every check below. countPageFiles() (and therefore
  // expectedStaticCount) excludes the same routes on the filesystem side.
  const routeLines = out.split('\n').filter((line) => !line.includes('[...'));

  const localeLines = routeLines.filter((line) => /\/(ar|tr|en)\b/.test(line));

  // When every setRequestLocale caller along a route's render chain is missing
  // (not just one), Next does not print per-locale `ƒ /ar` lines at all -- it
  // collapses the whole segment to a single unexpanded template line such as
  // `ƒ /[locale]` or `ƒ /[locale]/about`, which contains no "ar"/"tr"/"en"
  // substring. That line would silently slip past a check that only greps for
  // locale substrings, so it is matched separately here.
  const collapsedDynamicLines = routeLines.filter(
    (line) => line.includes('[locale]') && line.includes('ƒ'),
  );

  if (localeLines.length === 0 && collapsedDynamicLines.length === 0) {
    return {
      ok: false,
      message:
        'FAIL: no /ar, /tr or /en routes found in the build output.\n' + out,
    };
  }

  const dynamicLines = localeLines.filter((line) => line.includes('ƒ'));

  if (dynamicLines.length > 0 || collapsedDynamicLines.length > 0) {
    const lines = [
      'FAIL: these locale routes are dynamic (ƒ) but must be static (●).',
      'A page (or a layout) in the [locale] segment is probably missing setRequestLocale(locale).',
      '',
      ...dynamicLines.map((l) => '  ' + l.trim()),
      ...collapsedDynamicLines.map((l) => '  ' + l.trim()),
    ];
    return { ok: false, message: lines.join('\n') };
  }

  // Positive assertion, not just absence-of-ƒ: every matched locale line must
  // actually carry the static marker. Absence of `ƒ` is not proof of `●` --
  // if a future Next.js release changes the route-table glyphs, or reflows
  // spacing so the regexes above stop matching, dynamicLines and
  // collapsedDynamicLines both silently go to zero. Without this check the
  // script would print OK having verified nothing, which is exactly the
  // silent-pass defect this whole guard exists to prevent.
  const staticLines = localeLines.filter((line) => line.includes('●'));

  if (staticLines.length !== localeLines.length) {
    const unrecognized = localeLines.filter((line) => !line.includes('●'));
    const lines = [
      'FAIL: some locale route lines carry neither the dynamic (ƒ) nor the',
      "static (●) marker. The build output format may have changed in a way",
      'this script no longer understands -- treat this as unverified, not OK.',
      '',
      ...unrecognized.map((l) => '  ' + l.trim()),
    ];
    return { ok: false, message: lines.join('\n') };
  }

  if (staticLines.length !== expectedStaticCount) {
    const lines = [
      `FAIL: expected ${expectedStaticCount} static locale routes ` +
        '(locales x pages in the [locale] segment) but found ' +
        `${staticLines.length}.`,
      'A route may be missing from the build output, or a page/locale was',
      "added or removed without this guard's expectation changing to match.",
      '',
      ...staticLines.map((l) => '  ' + l.trim()),
    ];
    return { ok: false, message: lines.join('\n') };
  }

  const lines = [
    `OK: ${staticLines.length} locale routes are statically prerendered.`,
    ...staticLines.map((l) => '  ' + l.trim()),
  ];
  return { ok: true, message: lines.join('\n') };
}

function main() {
  // Expected count is derived, not hardcoded: routing.locales.length (from
  // src/i18n/routing.ts, the single source of truth for which locales exist)
  // times the number of page.tsx files under the [locale] segment (from the
  // filesystem, the single source of truth for which pages exist). This way
  // the guard doesn't drift out of date when Phase 3 adds more pages or a
  // locale is ever added/removed -- both numbers move with the code that
  // defines them.
  const pageFileCount = countPageFiles(LOCALE_SEGMENT_DIR);
  const expectedStaticCount = pageFileCount * routing.locales.length;

  let out;
  try {
    out = execSync('npx next build', { encoding: 'utf8' });
  } catch (err) {
    console.error(
      'FAIL: `next build` itself failed -- fix the build error below, then ' +
        're-run `npm run verify:static`. This guard cannot check route ' +
        'staticness until the build succeeds.\n',
    );
    console.error(err.stdout || err.message);
    process.exit(1);
  }

  const result = evaluateBuildOutput(out, expectedStaticCount);
  if (result.ok) {
    console.log(result.message);
  } else {
    console.error(result.message);
  }
  process.exit(result.ok ? 0 : 1);
}

// A naive `file://${process.argv[1]}` comparison breaks on a path like this
// project's, which contains spaces and parentheses that a template literal
// does not percent-encode the way import.meta.url does -- pathToFileURL
// applies the same escaping on both sides so the comparison is meaningful.
const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  main();
}
