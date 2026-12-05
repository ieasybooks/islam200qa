// What islam200qa.ieasybooks.com serves, as Cloudflare serves the app's web export in
// apps/app/dist (wrangler.jsonc, and the _headers scripts/web-build.ts writes).
// scripts/test-hosting.ts checks it against wrangler dev, and scripts/check-live.ts against the
// site after each deploy. See docs/web-deployment.md.
//
// - Every page answers at its address (/12 for 12.html, / for index.html) with its own bytes,
//   without a redirect, revalidated on each visit: every lesson, every chapter, and the app's other
//   pages among them.
// - Every other file answers at its path, byte for byte, with its type: cached for a year as
//   immutable when its name carries its content's hash, revalidated otherwise. The sitemap and
//   the app-links files under /.well-known among them, which Apple and Google fetch without
//   following a redirect; Apple's is JSON. robots.txt ends with the export's: the live site puts
//   the zone's own ahead of it.
// - An address that isn't a file, a missing script or font's included, is a 404 with the
//   not-found page (404.html), never cached.
// - Every answer has the headers _headers' /* rule gives it.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { APPLE_APP_LINKS } from "./app-links.ts";

export const SITE = "https://islam200qa.ieasybooks.com";
export const ROOT = join(import.meta.dirname, "..");
export const DIST = join(ROOT, "apps/app/dist");
/** Where the lessons' videos, recordings and posters come from (apps/app/src/lib/media.ts). */
export const MEDIA_URL = "https://islam200qa-media.ieasybooks.com";

// Cloudflare's own caching for static assets, which every file keeps unless _headers caches it as
// immutable.
export const REVALIDATE = "public, max-age=0, must-revalidate";
export const IMMUTABLE = "public, max-age=31536000, immutable";

// What _headers' /* rule adds to every answer.
export const EVERY_ANSWER: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
};

// Files Cloudflare reads instead of serving them.
const NOT_SERVED = new Set(["_headers", "_redirects", ".assetsignore"]);

const TYPES: Record<string, RegExp> = {
  ".html": /^text\/html/,
  ".js": /^(application|text)\/javascript/,
  ".json": /^application\/json/,
  ".png": /^image\/png/,
  ".webp": /^image\/webp/,
  ".svg": /^image\/svg\+xml/,
  ".ico": /^image\/(x-icon|vnd\.microsoft\.icon)/,
  ".ttf": /^font\/ttf/,
  ".css": /^text\/css/,
  ".txt": /^text\/plain/,
  ".xml": /^(application|text)\/xml/,
};

/** A file's type, by its extension; Apple's app-links file has none, and is JSON (scripts/app-links.ts). */
const typeOf = (file: string) => (file === APPLE_APP_LINKS ? TYPES[".json"] : TYPES[extname(file)]);

// The ieasybooks.com zone puts Cloudflare's own robots.txt, its content signals, ahead of the site's.
const ROBOTS = "robots.txt";

// The beacon the ieasybooks.com zone's Web Analytics adds to the live site's pages for browsers.
const BEACON = /<script[^>]*static\.cloudflareinsights\.com[^>]*><\/script>/g;

/** The app's pages besides the book's: the tabs, search, /app, and the site's own pages in both languages. */
export const PAGES = [
  "/",
  "/search",
  "/app",
  "/saved",
  "/downloads",
  "/settings",
  "/about",
  "/privacy",
  "/terms",
  "/support",
  "/en/about",
  "/en/privacy",
  "/en/terms",
  "/en/support",
];

type BookShape = { lessons: { id: string }[]; chapters: { id: number }[] };

/**
 * Every address the site has a page for: the app's pages, each lesson (/intro, /1 to /223,
 * /conclusion) and each chapter, from the book the app is built with
 * (apps/app/src/content/book.json, which scripts/build-content.ts writes).
 */
export function appAddresses(root = ROOT): string[] {
  const book = JSON.parse(readFileSync(join(root, "apps/app/src/content/book.json"), "utf8")) as BookShape;
  return [...PAGES, ...book.lessons.map((l) => `/${l.id}`), ...book.chapters.map((c) => `/chapters/${c.id}`)];
}

/** Addresses that aren't files: each gets the not-found page with a 404. */
export const NOT_FILES = [
  "/no-such-page",
  "/224",
  "/chapters/99",
  `/_expo/static/js/web/gone-${"0".repeat(32)}.js`,
  `/assets/gone.${"0".repeat(32)}.ttf`,
  "/_headers",
  // The Flutter app's, which a browser that cached its pages may still ask for.
  "/main.dart.js",
  "/manifest.json",
];

/** The export's files, as paths relative to it. */
export function buildFiles(dist = DIST): string[] {
  return readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(dist.length + 1))
    .filter((file) => !NOT_SERVED.has(file))
    .sort();
}

/**
 * The address Workers serves a page at (html_handling auto-trailing-slash): /x for x.html, / for
 * index.html. Undefined for any other file, for 404.html, and for Expo's route templates and
 * group copies ([id].html, +not-found.html, (tabs)/index.html), which no link names.
 */
export function pageAddress(file: string): string | undefined {
  if (!file.endsWith(".html") || file === "404.html") return undefined;
  const parts = file.split("/");
  if (parts.some((p) => /^[([+]/.test(p))) return undefined;
  if (file === "index.html") return "/";
  if (parts.at(-1) === "index.html") return `/${parts.slice(0, -1).join("/")}/`;
  return `/${file.slice(0, -".html".length)}`;
}

/** The path _headers names a file by: each part percent-encoded, as Cloudflare matches it. */
export const rulePath = (file: string) => `/${file.split("/").map(encodeURIComponent).join("/")}`;

/**
 * The address a file is asked for at: its own path, as pages and scripts name it (scripts/web-build.ts
 * makes sure they name files by plain addresses). A file no page names, such as an image's other
 * scales (close-icon@2x.png), is asked for at its percent-encoded address, which Cloudflare
 * redirects its own path to.
 */
export const fileAddress = (file: string) => (/^[A-Za-z0-9._~/-]+$/.test(file) ? `/${file}` : rulePath(file));

/** The paths _headers caches as immutable. Each names one file: a rule with * or a :placeholder would also match addresses that aren't files. */
export function immutablePaths(headers: string): string[] {
  const paths: string[] = [];
  let path = "";
  for (const line of headers.split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) path = line.trim();
    else if (/^\s*cache-control:.*immutable/i.test(line)) paths.push(path);
  }
  return paths;
}

const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
const get = (fetchFn: Fetch, url: string) => fetchFn(url, { redirect: "manual", signal: AbortSignal.timeout(30_000) });

type Want = { status?: number; bytes: Uint8Array; type?: RegExp; cache: string; html?: boolean; what?: string; ending?: boolean };

/** What's wrong with how `site` serves the export: each problem as a line. */
export async function hostingProblems(site: string, dist = DIST, fetchFn: Fetch = fetch, root = ROOT): Promise<string[]> {
  const problems: string[] = [];
  const immutable = new Set(immutablePaths(readFileSync(join(dist, "_headers"), "utf8")));
  const notFound = readFileSync(join(dist, "404.html"));

  async function check(path: string, want: Want): Promise<void> {
    let response: Response;
    let bytes: Uint8Array;
    try {
      response = await get(fetchFn, site + path);
      bytes = new Uint8Array(await response.arrayBuffer());
    } catch (error) {
      problems.push(`${path}: ${(error as Error).message}`);
      return;
    }
    const header = (name: string) => response.headers.get(name) ?? "none";
    const status = want.status ?? 200;
    const wrong: string[] = [];
    if (response.status !== status) {
      const to = response.headers.get("location");
      wrong.push(`HTTP ${response.status}${to ? ` to ${to}` : ""}, not ${status}`);
    } else {
      if (want.type && !want.type.test(header("content-type"))) wrong.push(`Content-Type ${header("content-type")}`);
      if (header("cache-control") !== want.cache) wrong.push(`Cache-Control ${header("cache-control")}`);
      for (const [name, value] of Object.entries(EVERY_ANSWER)) {
        if (header(name) !== value) wrong.push(`${name} ${header(name)}`);
      }
      const served = want.html ? Buffer.from(new TextDecoder().decode(bytes).replace(BEACON, "")) : bytes;
      const ours = want.ending ? Buffer.from(served).subarray(Math.max(0, served.length - want.bytes.length)) : served;
      if (sha256(ours) !== sha256(want.bytes)) wrong.push(want.what ?? "not this build's");
    }
    if (wrong.length) problems.push(`${path}: ${wrong.join(", ")}`);
  }

  const files = buildFiles(dist);
  const pages = new Map<string, string>();
  const checks: (() => Promise<void>)[] = [];
  for (const file of files) {
    const bytes = readFileSync(join(dist, file));
    const address = pageAddress(file);
    if (address) {
      pages.set(address, file);
      checks.push(() => check(address, { bytes, type: TYPES[".html"], cache: REVALIDATE, html: true, what: `not ${file}` }));
    } else if (!file.endsWith(".html")) {
      const cache = immutable.has(rulePath(file)) ? IMMUTABLE : REVALIDATE;
      checks.push(() => check(fileAddress(file), { bytes, type: typeOf(file), cache, ending: file === ROBOTS }));
    }
  }
  // A shared link, and the address the Flutter app's service worker updates itself from.
  const shared = pages.get("/12");
  if (shared) {
    checks.push(() => check("/12?utm_source=share", { bytes: readFileSync(join(dist, shared)), type: TYPES[".html"], cache: REVALIDATE, html: true, what: `not ${shared}` }));
  }
  if (files.includes("flutter_service_worker.js")) {
    checks.push(() => check("/flutter_service_worker.js?v=1", { bytes: readFileSync(join(dist, "flutter_service_worker.js")), type: TYPES[".js"], cache: REVALIDATE }));
  }
  for (const path of NOT_FILES) {
    checks.push(() => check(path, { status: 404, bytes: notFound, type: TYPES[".html"], cache: REVALIDATE, html: true, what: "not 404.html" }));
  }
  for (let i = 0; i < checks.length; i += 8) await Promise.all(checks.slice(i, i + 8).map((run) => run()));

  for (const address of appAddresses(root)) {
    if (!pages.has(address)) problems.push(`${address}: the export has no page for it`);
  }
  const rules = new Set(files.map(rulePath));
  for (const path of immutable) {
    if (!rules.has(path)) problems.push(`_headers caches ${path} as immutable, which isn't a file of the export`);
  }
  return problems;
}
