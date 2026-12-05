// The site's sitemap, sitemap.xml, which scripts/web-build.ts writes into the export and
// robots.txt (apps/app/public) names: every page search engines may list, by its address. The
// site's own pages pair with their English twins (/about and /en/about), each naming the other.
import { SITE } from "./hosting.ts";

/**
 * The pages search engines leave out, as they say (noindex, apps/app/src/lib/meta.ts): /app, an
 * address to share, search, which shows nothing until the reader asks, and the reader's own saved
 * lessons, downloads and settings.
 */
export const UNLISTED = ["/app", "/search", "/saved", "/downloads", "/settings"];

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** The sitemap of a site with these pages (hosting.ts's appAddresses), less the unlisted ones. */
export function sitemapXml(addresses: string[]): string {
  const listed = addresses.filter((a) => !UNLISTED.includes(a));
  const english = new Set(listed.filter((a) => a.startsWith("/en/")));
  const entries = listed.map((address) => {
    const arabic = address.startsWith("/en/") ? address.slice(3) : address;
    const twins = english.has(`/en${arabic}`) && listed.includes(arabic);
    const alternates = twins
      ? [
          ["ar", arabic],
          ["en", `/en${arabic}`],
          ["x-default", arabic],
        ].map(([lang, path]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escape(SITE + path)}"/>`)
      : [];
    return ["  <url>", `    <loc>${escape(SITE + address)}</loc>`, ...alternates, "  </url>"].join("\n");
  });
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">`,
    ...entries,
    `</urlset>`,
    ``,
  ].join("\n");
}

/** The addresses a sitemap lists, as paths. */
export const sitemapPaths = (xml: string) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);
