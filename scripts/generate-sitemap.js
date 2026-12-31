import fs from "fs";
import path from "path";

const DEFAULT_SITE_URL = "https://irfanrizkiaditri.vercel.app";
const FIRESTORE_BASE =
  "https://firestore.googleapis.com/v1/projects/fanra-dev/databases/(default)/documents";

function resolveBaseUrl() {
  const envUrl = process.env.SITE_URL;
  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === "https:" && parsed.hostname !== "irfanrizkiaditri.site") {
        return parsed.origin;
      }
    } catch {
      // fallback to default
    }
  }
  return DEFAULT_SITE_URL;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function isValidHttpsImageUrl(url) {
  if (typeof url !== "string" || !url.startsWith("https://")) return false;
  if (url.length > 2000) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

async function fetchFirestoreDocs(collectionName) {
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

function getStringField(doc, field) {
  return doc?.fields?.[field]?.stringValue || "";
}

function getTimestampIso(doc) {
  const ts = doc?.fields?.timestamp?.integerValue || doc?.fields?.createdAt?.integerValue;
  if (ts) {
    const num = Number(ts);
    if (!Number.isNaN(num) && num > 0) {
      return new Date(num).toISOString().split("T")[0];
    }
  }
  if (typeof doc?.updateTime === "string") {
    return doc.updateTime.split("T")[0];
  }
  return undefined;
}

async function generateSitemap() {
  const BASE_URL = resolveBaseUrl();
  const today = new Date().toISOString().split("T")[0];
  console.log(`Generating static fallback sitemap for ${BASE_URL}...`);

  const [galleryDocs, blogDocs, projectDocs] = await Promise.all([
    fetchFirestoreDocs("gallery_photos_production"),
    fetchFirestoreDocs("blog_posts_production"),
    fetchFirestoreDocs("projects_custom"),
  ]);

  const galleryImages = [];
  for (const doc of galleryDocs) {
    const src = getStringField(doc, "src");
    if (isValidHttpsImageUrl(src)) {
      const rawCaption = getStringField(doc, "caption").trim();
      galleryImages.push({
        loc: src,
        title: rawCaption
          ? `${rawCaption} – Irfan Rizki Aditri (Fanra)`
          : "Visual Diaries Photo by Irfan Rizki Aditri (Fanra)",
        caption: rawCaption || "Photography and visual diaries by Irfan Rizki Aditri (Fanra)",
      });
    }
  }

  const blogImages = [];
  const blogPostEntries = [];
  for (const doc of blogDocs) {
    const docId = typeof doc.name === "string" ? doc.name.split("/").pop() : "";
    if (!docId) continue;
    const title = getStringField(doc, "title").trim() || "Blog Post by Irfan Rizki Aditri";
    const img = getStringField(doc, "image") || getStringField(doc, "imageUrl");
    const lastmod = getTimestampIso(doc) || today;
    const postImages = [];

    if (isValidHttpsImageUrl(img)) {
      const imgObj = {
        loc: img,
        title: `${title} – Irfan Rizki Aditri (Fanra)`,
        caption: title,
      };
      postImages.push(imgObj);
      blogImages.push(imgObj);
    }

    blogPostEntries.push({
      loc: `${BASE_URL}/blog?id=${encodeURIComponent(docId)}`,
      lastmod,
      changefreq: "weekly",
      priority: "0.8",
      images: postImages,
    });
  }

  const projectImages = [];
  for (const doc of projectDocs) {
    const preview = getStringField(doc, "previewImage");
    const title = getStringField(doc, "title").trim() || "Project by Irfan Rizki Aditri";
    if (isValidHttpsImageUrl(preview)) {
      projectImages.push({
        loc: preview,
        title: `${title} – Irfan Rizki Aditri (Fanra)`,
        caption: getStringField(doc, "description").trim() || title,
      });
    }
  }

  const urls = [
    {
      loc: `${BASE_URL}/`,
      lastmod: today,
      changefreq: "daily",
      priority: "1.0",
      images: [
        {
          loc: "https://res.cloudinary.com/dew39kqhy/image/upload/f_auto,q_auto/v1783307767/og-image_m4c7xy.jpg",
          title: "Irfan Rizki Aditri (Fanra) – Perspective of Fanra",
          caption: "Personal portfolio and digital garden of Irfan Rizki Aditri (Fanra)",
        },
      ],
    },
    { loc: `${BASE_URL}/about`, lastmod: today, changefreq: "monthly", priority: "0.9" },
    { loc: `${BASE_URL}/projects`, lastmod: today, changefreq: "weekly", priority: "0.9", images: projectImages },
    { loc: `${BASE_URL}/gallery`, lastmod: today, changefreq: "weekly", priority: "0.9", images: galleryImages },
    { loc: `${BASE_URL}/music`, lastmod: today, changefreq: "weekly", priority: "0.8" },
    { loc: `${BASE_URL}/blog`, lastmod: today, changefreq: "weekly", priority: "0.9", images: blogImages },
    { loc: `${BASE_URL}/lab`, lastmod: today, changefreq: "weekly", priority: "0.8" },
    { loc: `${BASE_URL}/contact`, lastmod: today, changefreq: "monthly", priority: "0.8" },
    { loc: `${BASE_URL}/privacy`, lastmod: today, changefreq: "yearly", priority: "0.5" },
    { loc: `${BASE_URL}/terms`, lastmod: today, changefreq: "yearly", priority: "0.5" },
    ...blogPostEntries,
  ];

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`;

  for (const url of urls) {
    xml += `  <url>\n`;
    xml += `    <loc>${escapeXml(url.loc)}</loc>\n`;
    if (url.lastmod) {
      xml += `    <lastmod>${escapeXml(url.lastmod)}</lastmod>\n`;
    }
    xml += `    <changefreq>${url.changefreq}</changefreq>\n`;
    xml += `    <priority>${url.priority}</priority>\n`;

    if (url.images && url.images.length > 0) {
      for (const img of url.images) {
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

  const publicDir = path.resolve(process.cwd(), "public");
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  fs.writeFileSync(path.join(publicDir, "sitemap.xml"), xml, "utf-8");
  console.log(`Sitemap generated at public/sitemap.xml (${urls.length} URLs, ${galleryImages.length} gallery images)`);
  process.exit(0);
}

generateSitemap();
