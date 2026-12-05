// A small finished export (apps/app/dist) in a repository of its own, and Cloudflare serving it
// (wrangler.jsonc), for the unit tests.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join } from "node:path";
import { EVERY_ANSWER, IMMUTABLE, immutablePaths, MEDIA_URL, PAGES, REVALIDATE } from "./hosting.ts";

export const SITE = "https://islam200qa.ieasybooks.com";
export const H = "0123456789abcdef0123456789abcdef";
export const SCRIPT = `_expo/static/js/web/entry-${H}.js`;
export const FONT = `assets/fonts/IBMPlexSansArabic_400Regular.${H}.ttf`;
/** An image's other scale, which Expo exports and no page names. */
export const SCALED = `assets/icons/close.${H}@2x.png`;
export const KILL_SWITCH = "self.registration.unregister();\n";

export const HEADERS = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin

/${SCRIPT}
  Cache-Control: ${IMMUTABLE}

/${FONT}
  Cache-Control: ${IMMUTABLE}

/${SCALED.replace("@", "%40")}
  Cache-Control: ${IMMUTABLE}
`;

/** The book: the introduction, three questions and the conclusion, in one chapter. */
export const BOOK = { lessons: ["intro", "1", "2", "12", "conclusion"].map((id) => ({ id })), chapters: [{ id: 1 }] };

export const page = (title: string) => `<!DOCTYPE html><html><head><script src="/${SCRIPT}" defer></script></head><body>${title}</body></html>`;

const pageFile = (address: string) => (address === "/" ? "index.html" : `${address.slice(1)}.html`);

export const FILES: Record<string, string> = {
  ...Object.fromEntries([...PAGES, ...BOOK.lessons.map((l) => `/${l.id}`), "/chapters/1"].map((a) => [pageFile(a), page(a)])),
  "+not-found.html": page("not found"),
  "404.html": page("not found"),
  "[id].html": page("template"),
  "(tabs)/index.html": page("group copy"),
  [SCRIPT]: `var media="${MEDIA_URL}";`,
  [FONT]: "font",
  [SCALED]: "png",
  "favicon.svg": "<svg/>",
  "flutter_service_worker.js": KILL_SWITCH,
  _headers: HEADERS,
};

const scratch = join(tmpdir(), `islam200qa-web-${process.pid}`);

/** Removes every fake export; each test file calls it after its tests. */
export const removeFakeBuilds = () => rmSync(scratch, { recursive: true, force: true });

/**
 * A repository with the book and the kill switch in apps/app, and an export in apps/app/dist with
 * files (null leaves one out).
 */
export function fakeBuild(files: Record<string, string | null> = {}): { root: string; dist: string } {
  mkdirSync(scratch, { recursive: true });
  const root = mkdtempSync(join(scratch, "root-"));
  const dist = join(root, "apps/app/dist");
  const write = (path: string, text: string) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  };
  write(join(root, "apps/app/src/content/book.json"), JSON.stringify(BOOK));
  write(join(root, "apps/app/public/flutter_service_worker.js"), KILL_SWITCH);
  for (const [path, text] of Object.entries({ ...FILES, ...files })) {
    if (text !== null) write(join(dist, path), text);
  }
  return { root, dist };
}

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".ttf": "font/ttf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

export type Answer = { status: number; body?: string; headers?: Record<string, string> };

/**
 * The site as Cloudflare serves dist (wrangler.jsonc): x.html at /x, other files at their
 * percent-encoded paths, and 404.html with a 404 for anything else. answers replace what a path
 * gets.
 */
export function cloudflare(dist: string, answers: Record<string, Answer | Error> = {}) {
  const asked: string[] = [];
  const immutable = new Set(immutablePaths(readFileSync(join(dist, "_headers"), "utf8")));
  const fetchFn = async (url: string) => {
    asked.push(url);
    const { pathname } = new URL(url);
    const answer = answers[pathname];
    if (answer instanceof Error) throw answer;
    if (answer) return new Response(answer.body ?? "", { status: answer.status, headers: answer.headers });
    const encoded = pathname
      .split("/")
      .map((part) => encodeURIComponent(decodeURIComponent(part)))
      .join("/");
    if (encoded !== pathname) return new Response(null, { status: 307, headers: { location: encoded } });
    if (pathname.endsWith(".html")) return new Response(null, { status: 307, headers: { location: pathname.slice(0, -".html".length) } });
    const path = decodeURIComponent(pathname).slice(1);
    const isFile = (file: string) => file !== "_headers" && existsSync(join(dist, file)) && statSync(join(dist, file)).isFile();
    const served = [path === "" ? "index.html" : `${path}.html`, path].find(isFile);
    const file = served ?? "404.html";
    return new Response(readFileSync(join(dist, file)), {
      status: served ? 200 : 404,
      headers: {
        "content-type": TYPES[extname(file)] ?? "application/octet-stream",
        // _headers' rules match the address, whatever answers it.
        "cache-control": immutable.has(pathname) ? IMMUTABLE : REVALIDATE,
        ...EVERY_ANSWER,
      },
    });
  };
  return { fetchFn, asked };
}
