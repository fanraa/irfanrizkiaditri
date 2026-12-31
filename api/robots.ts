import type { VercelRequest, VercelResponse } from '@vercel/node';

const DEFAULT_SITE_URL = 'https://irfanrizkiaditri.vercel.app';
const VALID_HOSTNAME_RE =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

function isPublicHostname(host: string): boolean {
  const lower = host.toLowerCase();
  if (!VALID_HOSTNAME_RE.test(lower)) return false;
  if (
    lower === 'localhost' ||
    lower === 'irfanrizkiaditri.site' ||
    lower.endsWith('.irfanrizkiaditri.site') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.run.app') ||
    (lower.endsWith('.vercel.app') && lower !== 'irfanrizkiaditri.vercel.app') ||
    /^\d{1,3}(?:\.\d{1,3}){3}$/.test(lower)
  ) {
    return false;
  }
  return true;
}

function resolveSiteOrigin(req: VercelRequest): string {
  const rawHost = req.headers['x-forwarded-host'] || req.headers.host;
  const firstHost = Array.isArray(rawHost) ? rawHost[0] : rawHost;
  if (firstHost) {
    const cleanHost = firstHost.split(',')[0].trim().replace(/:\d+$/, '').toLowerCase();
    if (isPublicHostname(cleanHost)) {
      return `https://${cleanHost}`;
    }
  }
  if (process.env.SITE_URL) {
    try {
      const parsed = new URL(process.env.SITE_URL);
      if (parsed.protocol === 'https:' && isPublicHostname(parsed.hostname)) {
        return parsed.origin;
      }
    } catch {
      // ignore invalid env URL
    }
  }
  return DEFAULT_SITE_URL;
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).send('Method Not Allowed');
  }

  const origin = resolveSiteOrigin(req);
  const host = origin.replace(/^https?:\/\//, '');

  const body = [
    '# Perspective of Fanra - Irfan Rizki Aditri',
    '# Allow all search engines, image crawlers, and AI assistants',
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    'Disallow: /admin',
    '',
    'User-agent: Googlebot-Image',
    'Allow: /',
    '',
    'User-agent: Bingbot',
    'Allow: /',
    'Disallow: /admin',
    '',
    'User-agent: DuckDuckBot',
    'Allow: /',
    'Disallow: /admin',
    '',
    'User-agent: GPTBot',
    'Allow: /',
    'Disallow: /admin',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    'Disallow: /admin',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    'Disallow: /admin',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    'Disallow: /admin',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
    'Disallow: /admin',
    '',
    `Host: ${host}`,
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return res.status(200).send(body);
}
