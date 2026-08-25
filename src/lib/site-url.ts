type Env = Record<string, string | undefined>;

/**
 * Resolves the public origin without ever hardcoding a domain, so the site
 * works on localhost and on Vercel preview URLs before a real domain exists.
 */
export function getSiteUrl(env: Env = process.env as Env): string {
  const configured = env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/+$/, '');
  if (env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return 'http://localhost:3000';
}
