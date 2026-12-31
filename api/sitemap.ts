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

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function isValidHttpsImageUrl(url: unknown): url is string {
  if (typeof url !== 'string' || !url.startsWith('https://')) return false;
  if (url.length > 2000) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

async function fetchFirestoreDocs(collectionName: string): Promise<any[]> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${FIRESTORE_BASE}/${collectionName}?pageSize=100`, {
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

function getTimestampIso(doc: any): string | undefined {
  const ts = doc?.fields?.timestamp?.integerValue || doc?.fields?.createdAt?.integerValue;
  if (ts) {
    const num = Number(ts);
    if (!Number.isNaN(num) && num > 0) {
      return new Date(num).toISOString().split('T')[0];
    }
  }
  if (typeof doc?.updateTime === 'string') {
    return doc.updateTime.split('T')[0];
  }
  return undefined;
}

interface SitemapImage {
  loc: string;
  title: string;
  caption?: string;
}

interface SitemapEntry {
  loc: string;
  lastmod?: string;
  changefreq: string;
  priority: string;
  images?: SitemapImage[];
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).send('Method Not Allowed');
  }

  const origin = resolveSiteOrigin(req);
  const today = new Date().toISOString().split('T')[0];

  const [galleryDocs, blogDocs, projectDocs] = await Promise.all([
    fetchFirestoreDocs('gallery_photos_production'),
    fetchFirestoreDocs('blog_posts_production'),
    fetchFirestoreDocs('projects_custom'),
  ]);

  const galleryImages: SitemapImage[] = [];
  for (const doc of galleryDocs) {
    const src = getStringField(doc, 'src');
    if (isValidHttpsImageUrl(src)) {
      const rawCaption = getStringField(doc, 'caption').trim();
      const title = rawCaption
        ? `${rawCaption} – Irfan Rizki Aditri (Fanra)`
        : 'Visual Diaries Photo by Irfan Rizki Aditri (Fanra)';
      galleryImages.push({
        loc: src,
        title,
        caption: rawCaption || 'Photography and visual diaries by Irfan Rizki Aditri (Fanra)',
      });
    }
  }

  const blogImages: SitemapImage[] = [];
  const blogPostEntries: SitemapEntry[] = [];
  for (const doc of blogDocs) {
    const docId = typeof doc.name === 'string' ? doc.name.split('/').pop() : '';
    if (!docId) continue;
    const title = getStringField(doc, 'title').trim() || 'Blog Post by Irfan Rizki Aditri';
    const img = getStringField(doc, 'image') || getStringField(doc, 'imageUrl');
    const lastmod = getTimestampIso(doc) || today;
    const postImages: SitemapImage[] = [];

    if (isValidHttpsImageUrl(img)) {
      const imgObj: SitemapImage = {
        loc: img,
        title: `${title} – Irfan Rizki Aditri (Fanra)`,
        caption: title,
      };
      postImages.push(imgObj);
      blogImages.push(imgObj);
    }

    blogPostEntries.push({
      loc: `${origin}/blog?id=${encodeURIComponent(docId)}`,
      lastmod,
      changefreq: 'weekly',
      priority: '0.8',
      images: postImages,
    });
  }

  const projectImages: SitemapImage[] = [];
  for (const doc of projectDocs) {
    const preview = getStringField(doc, 'previewImage');
    const title = getStringField(doc, 'title').trim() || 'Project by Irfan Rizki Aditri';
    if (isValidHttpsImageUrl(preview)) {
      projectImages.push({
        loc: preview,
        title: `${title} – Irfan Rizki Aditri (Fanra)`,
        caption: getStringField(doc, 'description').trim() || title,
      });
    }
  }

  const entries: SitemapEntry[] = [
    {
      loc: `${origin}/`,
      lastmod: today,
      changefreq: 'daily',
      priority: '1.0',
      images: [
        {
          loc: 'https://res.cloudinary.com/dew39kqhy/image/upload/f_auto,q_auto/v1783307767/og-image_m4c7xy.jpg',
          title: 'Irfan Rizki Aditri (Fanra) – Perspective of Fanra',
          caption: 'Personal portfolio and digital garden of Irfan Rizki Aditri (Fanra)',
        },
      ],
    },
    { loc: `${origin}/about`, lastmod: today, changefreq: 'monthly', priority: '0.9' },
    { loc: `${origin}/projects`, lastmod: today, changefreq: 'weekly', priority: '0.9', images: projectImages },
    { loc: `${origin}/gallery`, lastmod: today, changefreq: 'weekly', priority: '0.9', images: galleryImages },
    { loc: `${origin}/music`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
    { loc: `${origin}/blog`, lastmod: today, changefreq: 'weekly', priority: '0.9', images: blogImages },
    { loc: `${origin}/lab`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
    { loc: `${origin}/contact`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
    { loc: `${origin}/privacy`, lastmod: today, changefreq: 'yearly', priority: '0.5' },
    { loc: `${origin}/terms`, lastmod: today, changefreq: 'yearly', priority: '0.5' },
    ...blogPostEntries,
  ];

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`;

  for (const entry of entries) {
    xml += `  <url>\n`;
    xml += `    <loc>${escapeXml(entry.loc)}</loc>\n`;
    if (entry.lastmod) {
      xml += `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n`;
    }
    xml += `    <changefreq>${entry.changefreq}</changefreq>\n`;
    xml += `    <priority>${entry.priority}</priority>\n`;

    if (entry.images && entry.images.length > 0) {
      for (const img of entry.images) {
        xml += `    <image:image>\n`;
        xml += `      <image:loc>${escapeXml(img.loc)}</image:loc>\n`;
        xml += `      <image:title>${escapeXml(img.title)}</image:title>\n`;
        if (img.caption) {
          xml += `      <image:caption>${escapeXml(img.caption)}</image:caption>\n`;
        }
        xml += `    </image:image>\n`;
      }
    }

    xml += `  </url>\n`;
  }

  xml += `</urlset>\n`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return res.status(200).send(xml);
}
