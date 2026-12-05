import { describe, expect, test } from "bun:test";
import { appAddresses } from "./hosting.ts";
import { sitemapPaths, sitemapXml, UNLISTED } from "./sitemap.ts";

const entries = (xml: string) =>
  [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, entry]) => ({
    path: new URL(/<loc>([^<]+)<\/loc>/.exec(entry!)![1]!).pathname,
    alternates: [...entry!.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(([, lang, href]) => [lang, new URL(href!).pathname]),
  }));

describe("the sitemap", () => {
  test("lists the pages search engines may list, and pairs the site's own pages with their English twins", () => {
    const about = [
      ["ar", "/about"],
      ["en", "/en/about"],
      ["x-default", "/about"],
    ];
    expect(entries(sitemapXml(["/", "/search", "/app", "/saved", "/about", "/en/about", "/en/terms", "/12", "/chapters/1"]))).toEqual([
      { path: "/", alternates: [] },
      { path: "/about", alternates: about },
      { path: "/en/about", alternates: about },
      { path: "/en/terms", alternates: [] },
      { path: "/12", alternates: [] },
      { path: "/chapters/1", alternates: [] },
    ]);
  });

  test("is a sitemap of the site's addresses", () => {
    const xml = sitemapXml(appAddresses());
    expect(xml).toStartWith(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n`);
    const paths = sitemapPaths(xml);
    expect(paths).toEqual(appAddresses().filter((a) => !UNLISTED.includes(a)));
    expect(paths.filter((p) => /^\/\d+$/.test(p))).toHaveLength(223);
    for (const path of ["/", "/intro", "/conclusion", "/chapters/7", "/about", "/en/support"]) expect(paths).toContain(path);
    for (const path of UNLISTED) expect(paths).not.toContain(path);
    expect(new Set(paths).size).toBe(paths.length);
  });
});
