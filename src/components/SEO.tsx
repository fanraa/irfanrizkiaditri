import { Helmet } from 'react-helmet-async';
import { getCanonicalUrl, isPublicSiteHostname } from '@/lib/siteUrl';

export const DEFAULT_OG_IMAGE =
  'https://res.cloudinary.com/dew39kqhy/image/upload/f_auto,q_auto/v1783307767/og-image_m4c7xy.jpg';

interface SEOProps {
  title: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  url?: string;
  type?: string;
  noIndex?: boolean;
  keywords?: string;
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
  isHome?: boolean;
}

function resolveCanonical(explicitUrl?: string): string {
  if (explicitUrl) {
    try {
      const parsed = new URL(explicitUrl);
      if (parsed.protocol === 'https:' && isPublicSiteHostname(parsed.hostname)) {
        return explicitUrl;
      }
    } catch {
      // ignore invalid URL and use active canonical URL
    }
  }
  return getCanonicalUrl();
}

function serializeJsonLd(data: Record<string, unknown> | Record<string, unknown>[]): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function SEO({
  title,
  description = 'Official portfolio and digital garden of Irfan Rizki Aditri (Fanra) – Perspective of Fanra. Explore projects, gallery, curated playlist, blog, and contact.',
  image = DEFAULT_OG_IMAGE,
  imageAlt = 'Irfan Rizki Aditri (Fanra) – Perspective of Fanra',
  url,
  type = 'website',
  noIndex = false,
  keywords,
  structuredData,
  isHome = false,
}: SEOProps) {
  const fullTitle = isHome
    ? 'Irfan Rizki Aditri (Fanra) – Perspective of Fanra'
    : `${title} | Irfan Rizki Aditri (Fanra)`;

  const canonicalUrl = resolveCanonical(url);
  const safeImage = image && image.startsWith('https://') ? image : DEFAULT_OG_IMAGE;
  const robotsContent = noIndex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      <meta name="robots" content={robotsContent} />
      <link rel="canonical" href={canonicalUrl} />

      {/* Open Graph */}
      <meta property="og:site_name" content="Perspective of Fanra" />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={safeImage} />
      <meta property="og:image:alt" content={imageAlt} />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={canonicalUrl} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={safeImage} />
      <meta name="twitter:image:alt" content={imageAlt} />

      {/* Structured Data (JSON-LD) */}
      {structuredData && (
        <script type="application/ld+json">{serializeJsonLd(structuredData)}</script>
      )}
    </Helmet>
  );
}
