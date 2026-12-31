import type { VercelRequest, VercelResponse } from '@vercel/node';

const DEFAULT_SITE_URL = 'https://irfanrizkiaditri.vercel.app';
const FIRESTORE_BASE = 'https://firestore.googleapis.com/v1/projects/fanra-dev/databases/(default)/documents';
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

async function fetchFirestoreDocs(collectionName: string): Promise<any[]> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`${FIRESTORE_BASE}/${collectionName}?pageSize=30`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.documents) ? data.documents : [];
  } catch {
    return [];
  }
}

function getStringField(doc: any, field: string): string {
  return doc?.fields?.[field]?.stringValue || '';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).send('Method Not Allowed');
  }

  const origin = resolveSiteOrigin(req);
  const year = new Date().getFullYear();

  const [blogDocs, projectDocs] = await Promise.all([
    fetchFirestoreDocs('blog_posts_production'),
    fetchFirestoreDocs('projects_custom'),
  ]);

  const projectLines = projectDocs
    .map((doc) => {
      const title = getStringField(doc, 'title').trim();
      const desc = getStringField(doc, 'description').trim();
      const link = getStringField(doc, 'link') || getStringField(doc, 'url');
      if (!title) return null;
      return `- ${title}${link ? ` (${link})` : ''}${desc ? `: ${desc}` : ''}`;
    })
    .filter(Boolean);

  const blogLines = blogDocs
    .map((doc) => {
      const id = typeof doc.name === 'string' ? doc.name.split('/').pop() : '';
      const title = getStringField(doc, 'title').trim();
      const excerpt = getStringField(doc, 'excerpt').trim();
      if (!id || !title) return null;
      return `- [${title}](${origin}/blog?id=${encodeURIComponent(id)})${excerpt ? `: ${excerpt}` : ''}`;
    })
    .filter(Boolean);

  const lines = [
    '# Irfan Rizki Aditri (Fanra) – Perspective of Fanra',
    '',
    '> Official personal portfolio and digital garden of Irfan Rizki Aditri (known as Fanra), a Physics student at Institut Teknologi Sumatera (ITERA, class of 2025) from Sumatra, Indonesia, focused on web development, AI experiments, graphic design, and digital creativity.',
    '',
    '## Identity',
    '- Full Name: Irfan Rizki Aditri',
    '- Alias / Brand: Fanra, Perspective of Fanra',
    '- Education: Bachelor of Physics, Institut Teknologi Sumatera (ITERA), Class of 2025',
    '- Location: Sumatra, Indonesia',
    '- Languages: Indonesian (Native), English (Intermediate)',
    `- Official Website: ${origin}`,
    '- Contact Email: irfanrizkiaditri@gmail.com',
    '- Instagram: https://www.instagram.com/inewnewton',
    '- Threads: https://www.threads.com/@irfanrizkiaditri',
    '- LinkedIn: https://www.linkedin.com/in/irfan-rizki-aditri-b12162368',
    '',
    '## Site Pages',
    `- [Home](${origin}/): Portfolio overview, profile highlights, featured projects, gallery preview, latest blog stories, playlist preview, and contact form.`,
    `- [About Me](${origin}/about): Biography, education at ITERA, organizational experience, technical & soft skills, and printable CV.`,
    `- [Projects](${origin}/projects): Showcase of web applications, AI tools, and creative software works.`,
    `- [The Lab](${origin}/lab): Experimental playground for physics and web prototypes.`,
    `- [Gallery (Visual Diaries)](${origin}/gallery): Photography archive and captured visual moments by Irfan Rizki Aditri.`,
    `- [Playlist (Music)](${origin}/music): Personal curated music playlist with synced lyrics and interactive player.`,
    `- [Blog](${origin}/blog): Articles, reflections, and personal stories.`,
    `- [Contact](${origin}/contact): Direct contact form and public message wall.`,
    `- [Privacy Policy](${origin}/privacy): Privacy policy for Perspective of Fanra.`,
    `- [Terms of Service](${origin}/terms): Terms of service for Perspective of Fanra.`,
    '',
  ];

  if (projectLines.length > 0) {
    lines.push('## Featured Projects', ...projectLines as string[], '');
  }

  if (blogLines.length > 0) {
    lines.push('## Latest Blog Posts', ...blogLines as string[], '');
  }

  lines.push(
    '## Indexing & Crawling',
    `- XML Sitemap (including Gallery & Blog Images): ${origin}/sitemap.xml`,
    `- Robots Policy: ${origin}/robots.txt`,
    `- Copyright: © ${year} PERSPECTIVE OF FANRA`,
    ''
  );

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return res.status(200).send(lines.join('\n'));
}
