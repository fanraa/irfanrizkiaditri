export const DEFAULT_SITE_URL = "https://irfanrizkiaditri.vercel.app";

const VALID_HOSTNAME_RE =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function isPublicSiteHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (!VALID_HOSTNAME_RE.test(lower)) return false;
  if (
    lower === "localhost" ||
    lower === "irfanrizkiaditri.site" ||
    lower.endsWith(".irfanrizkiaditri.site") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".run.app") ||
    (lower.endsWith(".vercel.app") && lower !== "irfanrizkiaditri.vercel.app") ||
    /^\d{1,3}(?:\.\d{1,3}){3}$/.test(lower)
  ) {
    return false;
  }
  return true;
}

/**
 * Automatically resolves the currently active public domain:
 * - If visited on a custom domain (e.g., future domain), returns that domain's https origin.
 * - If visited on irfanrizkiaditri.vercel.app, returns https://irfanrizkiaditri.vercel.app.
 * - On localhost or preview hosts, safely falls back to https://irfanrizkiaditri.vercel.app.
 */
export function getActiveSiteOrigin(): string {
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    if (isPublicSiteHostname(hostname)) {
      return `https://${hostname}`;
    }
  }
  return DEFAULT_SITE_URL;
}

export function getActiveSiteHost(): string {
  return getActiveSiteOrigin().replace(/^https?:\/\//, "");
}

export function getCanonicalUrl(pathname?: string, search?: string): string {
  const origin = getActiveSiteOrigin();
  const path =
    pathname ??
    (typeof window !== "undefined" ? window.location.pathname : "/");
  const normalizedPath = path === "/" ? "/" : path.replace(/\/+$/, "");

  const rawSearch =
    search ?? (typeof window !== "undefined" ? window.location.search : "");
  // Keep meaningful content query params (e.g., blog ?id=...) while stripping tracking noise
  if (rawSearch) {
    try {
      const params = new URLSearchParams(rawSearch);
      const id = params.get("id");
      if (id && normalizedPath === "/blog") {
        return `${origin}${normalizedPath}?id=${encodeURIComponent(id)}`;
      }
    } catch {
      // ignore malformed query strings
    }
  }

  return `${origin}${normalizedPath}`;
}
