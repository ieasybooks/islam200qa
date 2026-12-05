// Builds the website as it deploys, into apps/app/dist, then finishes and checks it:
//
//   bun scripts/web-build.ts             (bun run web:build)
//   bun scripts/web-build.ts --no-build  (only the checks, on apps/app/dist as it is)
//
// The build writes the book (scripts/build-content.ts), then exports the app for the web
// (apps/app's export:web) with the lessons' media at MEDIA_URL, whatever a .env or the shell
// says, and with plain asset addresses (ISLAM200QA_WEB_EXPORT, apps/app/metro.config.js). Then
// it finishes the export for Workers Static Assets (wrangler.jsonc):
//
// - 404.html, the not-found page, which Workers serves with a 404 for any unknown address.
// - sitemap.xml, the pages search engines may list (scripts/sitemap.ts), which robots.txt names.
// - .well-known/apple-app-site-association, Apple's file for the app links: the pages the apps
//   open (scripts/app-links.ts). Android's, assetlinks.json, comes from apps/app/public.
// - x.html for any x/index.html: Workers serves /x from x.html, but redirects /x to /x/ when the
//   page is x/index.html. Group copies such as (tabs)/index.html aren't addresses and stay.
// - Font preloads. Expo preloads every face the app loads, on every page, a megabyte in all. A page
//   keeps the preloads of the faces its markup draws with; the others load when the app asks.
// - _headers: every answer gets nosniff, DENY framing and the referrer policy. Files whose names
//   carry their content's hash (_expo/static, assets) are cached for a year as immutable, each by
//   its own rule: a rule with * would also mark the 404 page served for a missing one immutable.
//   Apple's app-links file, which has no extension, is served as JSON. Everything else (the pages, the icons, the Flutter app's old service worker) keeps Workers'
//   public, max-age=0, must-revalidate, so a deploy shows at once. Since a hashed file is cached
//   under its name for a year, nothing here may change one: it fails if a step did.
//
// The checks fail the build if a page the site needs is missing, if the export would reach
// another media host than MEDIA_URL (a LAN media server's, say), or if Cloudflare would serve it
// otherwise than the hosting tests expect. See docs/web-deployment.md.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, sep } from "node:path";
import { ANDROID_APP_LINKS, APPLE_APP_LINKS, appleAppLinks } from "./app-links.ts";
import { appAddresses, buildFiles, DIST, EVERY_ANSWER, IMMUTABLE, immutablePaths, MEDIA_URL, pageAddress, ROOT, rulePath, SITE } from "./hosting.ts";
import { sitemapXml, UNLISTED } from "./sitemap.ts";

// Workers Static Assets' limits.
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 20_000;
/** Cloudflare reads at most 100 rules from _headers. */
export const MAX_RULES = 100;

const HASHED_DIRS = ["_expo/static", "assets"];
const HASH = /[0-9a-f]{32}/;

function* files(dir: string): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, e.name);
    if (e.isDirectory()) yield* files(path);
    else yield path;
  }
}

const relativeFile = (dist: string, file: string) => relative(dist, file).split(sep).join("/");

/** The _headers the export gets, and how many hashed files it caches as immutable. */
export function headersFor(dist: string): { text: string; hashed: number } {
  const hashed: string[] = [];
  const unhashed: string[] = [];
  for (const dir of HASHED_DIRS) {
    if (!existsSync(join(dist, dir))) continue;
    for (const file of files(join(dist, dir))) (HASH.test(file.split(sep).pop()!) ? hashed : unhashed).push(relativeFile(dist, file));
  }
  if (unhashed.length) {
    throw new Error(`files without a content hash in their names, which can't be cached as immutable: ${unhashed.join(", ")}`);
  }
  const every = Object.entries(EVERY_ANSWER).map(([name, value]) => `  ${name.replace(/(^|-)[a-z]/g, (c) => c.toUpperCase())}: ${value}`);
  const rules = [
    `/*\n${every.join("\n")}`,
    ...(existsSync(join(dist, "_expo/loaders")) ? ["/_expo/loaders/*\n  Content-Type: application/json; charset=utf-8"] : []),
    ...(existsSync(join(dist, APPLE_APP_LINKS)) ? [`/${APPLE_APP_LINKS}\n  Content-Type: application/json`] : []),
    ...hashed
      .map(rulePath)
      .sort()
      .map((path) => `${path}\n  Cache-Control: ${IMMUTABLE}`),
  ];
  if (rules.length > MAX_RULES) {
    throw new Error(`${rules.length} header rules, over Cloudflare's ${MAX_RULES}: cache the hashed files another way, such as a Worker in front of the assets`);
  }
  return { text: `${rules.join("\n\n")}\n`, hashed: hashed.length };
}

/**
 * Moves each folder's home page, x/index.html, to x.html, so Workers serves it at /x rather than
 * redirecting there to /x/. Group copies such as (tabs)/index.html aren't addresses and stay.
 * Returns the pages it moved.
 */
export function pagesWithoutSlash(dist: string): string[] {
  const moved: string[] = [];
  for (const file of [...files(dist)]) {
    const parts = relative(dist, file).split(sep);
    if (parts.length < 2 || parts.at(-1) !== "index.html" || parts.some((p) => /^[([]/.test(p))) continue;
    const target = join(dist, ...parts.slice(0, -2), `${parts.at(-2)}.html`);
    if (existsSync(target)) continue;
    renameSync(file, target);
    moved.push(relativeFile(dist, target));
  }
  return moved.sort();
}

/** A file name a browser asks for as it is, which Cloudflare serves without a redirect. */
const PLAIN_NAME = /^[A-Za-z0-9._~-]+$/;
const md5 = (text: string) => createHash("md5").update(text).digest("hex");

/**
 * Renames the scripts whose names have characters Cloudflare answers with a redirect to their
 * percent-encoded form, such as a route's own script, [id]-<hash>.js, which every lesson page
 * loads: each such character becomes _. A script naming a renamed one changes, so it takes a new
 * name with its new content's hash, as Expo names scripts, and so on up to the pages, so a name
 * never holds other bytes than the ones it was first served with. Returns the old and new
 * addresses.
 */
export function plainScriptNames(dist: string): [string, string][] {
  const dir = join(dist, "_expo/static");
  if (!existsSync(dir)) return [];
  const address = (file: string) => `/${relativeFile(dist, file)}`;
  const renamed = new Map<string, string>();
  for (const file of [...files(dir)]) {
    if (PLAIN_NAME.test(basename(file))) continue;
    const to = join(dirname(file), basename(file).replace(/[^A-Za-z0-9._~-]/g, "_"));
    renameSync(file, to);
    renamed.set(address(file), address(to));
  }
  const rewrite = (text: string) => [...renamed].reduce((t, [from, to]) => t.split(from).join(to), text);
  // Scripts and style sheets naming a renamed file, until none does.
  for (let round = 0, changed = renamed.size > 0; changed; round++) {
    if (round === 10) throw new Error("the export's scripts name each other in a loop; their names can't be made plain");
    changed = false;
    for (const file of [...files(dir)]) {
      if (!/\.(js|css)$/.test(file)) continue;
      const text = readFileSync(file, "utf8");
      const next = rewrite(text);
      if (next === text) continue;
      if (!HASH.test(basename(file))) throw new Error(`${relativeFile(dist, file)} names a renamed script, but has no hash in its name to change`);
      const to = join(dirname(file), basename(file).replace(HASH, md5(next)));
      writeFileSync(to, next);
      rmSync(file);
      renamed.set(address(file), address(to));
      changed = true;
    }
  }
  for (const file of files(dist)) {
    if (!file.endsWith(".html")) continue;
    const text = readFileSync(file, "utf8");
    const next = rewrite(text);
    if (next !== text) writeFileSync(file, next);
  }
  return [...renamed];
}

/** Files whose names name assets: the pages, the scripts, and style sheets. */
const NAMES_ASSETS = /\.(html|js|css)$/;
const ASSET_URL = /\/assets\/[^"'()\s\\]+/g;
/** Characters an address would have to percent-encode. */
const ENCODED = /[^A-Za-z0-9._~/-]/;

/**
 * Each "page or script: address" where a page, script or style sheet names a file under assets/
 * by an address with characters Cloudflare would answer with a redirect to their percent-encoded
 * form. The web export names none (apps/app/plugins/plain-asset-paths.js).
 */
export function encodedAssetAddresses(dist: string): string[] {
  const found = new Set<string>();
  for (const file of files(dist)) {
    if (!NAMES_ASSETS.test(file)) continue;
    for (const [url] of readFileSync(file, "utf8").matchAll(ASSET_URL)) {
      if (ENCODED.test(url) && existsSync(join(dist, url))) found.add(`${relativeFile(dist, file)}: ${url}`);
    }
  }
  return [...found].sort();
}

/** Each hashed file's SHA-256, by its path in the export. */
export function hashedContents(dist: string): Map<string, string> {
  const digests = new Map<string, string>();
  for (const dir of HASHED_DIRS) {
    if (!existsSync(join(dist, dir))) continue;
    for (const file of files(join(dist, dir))) {
      digests.set(relativeFile(dist, file), createHash("sha256").update(readFileSync(file)).digest("hex"));
    }
  }
  return digests;
}

/** The hashed files that changed or went since `before` (hashedContents) was taken. */
export function changedHashedFiles(dist: string, before: Map<string, string>): string[] {
  const now = hashedContents(dist);
  return [...before]
    .filter(([path, digest]) => now.get(path) !== digest)
    .map(([path]) => path)
    .sort();
}

const FONT_FACES = /<style id="expo-generated-fonts">[\s\S]*?<\/style>/;
const FONT_PRELOAD = /<link rel="preload" href="([^"]+)" as="font"[^>]*\/>/g;
const STYLESHEET = /<style id="react-native-stylesheet">([\s\S]*?)<\/style>/;

/**
 * A page without the preloads of the fonts it doesn't draw with. A page draws with a family when
 * its markup names it in a style attribute, or names a class that sets it. React Native Web's
 * style sheet holds every style the app made, used on the page or not.
 */
export function trimFontPreloads(html: string): string {
  const faces = FONT_FACES.exec(html)?.[0] ?? "";
  const familyOf = new Map([...faces.matchAll(/font-family:"([^"]+)";src:url\("([^"]+)"\)/g)].map((m) => [m[2]!, m[1]!]));
  const sheet = STYLESHEET.exec(html)?.[1] ?? "";
  const markup = html.replace(FONT_FACES, "").replace(FONT_PRELOAD, "").replace(STYLESHEET, "");
  const classes = new Set([...markup.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1]!.split(" ")));
  const drawn = (family: string) =>
    new RegExp(`${family}(?![\\w])`).test(markup) ||
    [...sheet.matchAll(/\.([\w-]+)\{[^}]*font-family:([^;}]+)/g)].some((m) => m[2] === family && classes.has(m[1]!));
  return html.replace(FONT_PRELOAD, (link, href: string) => {
    const family = familyOf.get(href);
    return family === undefined || drawn(family) ? link : "";
  });
}

/** Trims every page's font preloads; returns how many preloads it removed. */
export function trimPagesFontPreloads(dist: string): number {
  let removed = 0;
  for (const file of files(dist)) {
    if (!file.endsWith(".html")) continue;
    const html = readFileSync(file, "utf8");
    const next = trimFontPreloads(html);
    if (next === html) continue;
    removed += (html.match(FONT_PRELOAD)?.length ?? 0) - (next.match(FONT_PRELOAD)?.length ?? 0);
    writeFileSync(file, next);
  }
  return removed;
}

/** Finishes an export (see the top of this file); returns what it did, for the log. */
export function finish(dist: string, root = ROOT): string {
  const encoded = encodedAssetAddresses(dist);
  if (encoded.length) {
    throw new Error(
      `the export names assets by addresses Cloudflare redirects; export with ISLAM200QA_WEB_EXPORT=1 (apps/app/metro.config.js):\n${encoded.map((e) => `  - ${e}`).join("\n")}`,
    );
  }
  const plain = plainScriptNames(dist);
  const before = hashedContents(dist);
  const trimmed = trimPagesFontPreloads(dist);
  copyFileSync(join(dist, "+not-found.html"), join(dist, "404.html"));
  writeFileSync(join(dist, "sitemap.xml"), sitemapXml(appAddresses(root)));
  mkdirSync(dirname(join(dist, APPLE_APP_LINKS)), { recursive: true });
  writeFileSync(join(dist, APPLE_APP_LINKS), appleAppLinks(root));
  const moved = pagesWithoutSlash(dist);
  const { text, hashed } = headersFor(dist);
  writeFileSync(join(dist, "_headers"), text);
  const changed = changedHashedFiles(dist, before);
  if (changed.length) throw new Error(`finishing the export changed files cached as immutable under their names: ${changed.join(", ")}`);
  return `${plain.length} scripts renamed to plain names, ${trimmed} font preloads of faces pages don't draw with dropped, 404.html, the sitemap, Apple's app-links file, ${moved.join(", ") || "no pages moved"}, and immutable caching for ${hashed} hashed files`;
}

/** An address on this machine or a private network, such as a LAN media server's. */
const LOCAL_URL = /https?:\/\/(?:localhost|127(?:\.\d{1,3}){3}|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})(?::\d+)?[^"'`\s]*/g;

/** What's wrong with the export for deploying it: each problem as a line. */
export function buildProblems(dist = DIST, root = ROOT): string[] {
  const problems: string[] = [];
  const list = buildFiles(dist);
  const has = new Set(list);
  const read = (file: string) => readFileSync(join(dist, file), "utf8");

  // Cloudflare applies _redirects before serving files.
  if (existsSync(join(dist, "_redirects"))) problems.push("_redirects: Cloudflare would apply it before serving any file");
  if (!has.has("404.html")) problems.push("404.html: missing; Workers would answer an unknown address with an empty 404");
  else if (has.has("+not-found.html") && read("404.html") !== read("+not-found.html")) problems.push("404.html: not the app's not-found page (+not-found.html)");

  // Every page the site has, at an address Workers serves without a redirect.
  const pages = new Set(list.map(pageAddress).filter((a) => a !== undefined));
  for (const address of appAddresses(root)) {
    if (!pages.has(address)) problems.push(`${address}: no page in the export`);
  }
  for (const address of pages) {
    if (address !== "/" && address.endsWith("/")) problems.push(`${address.slice(1)}index.html: Workers would redirect ${address.slice(0, -1)} to ${address}; serve it as ${address.slice(1, -1)}.html`);
  }

  // Search engines: robots.txt names the sitemap, which lists the pages they may list, and the
  // others ask them to leave them out.
  if (!has.has("robots.txt") || !read("robots.txt").includes(`Sitemap: ${SITE}/sitemap.xml`)) problems.push(`robots.txt: doesn't name ${SITE}/sitemap.xml`);
  if (!has.has("sitemap.xml")) problems.push("sitemap.xml: missing; finish the export first");
  else if (read("sitemap.xml") !== sitemapXml(appAddresses(root))) problems.push("sitemap.xml: not the site's pages; finish the export again");
  const pageFiles = new Map(list.map((file) => [pageAddress(file), file] as const));
  for (const address of appAddresses(root)) {
    const file = pageFiles.get(address);
    if (!file) continue;
    const unlisted = UNLISTED.includes(address);
    if (/<meta name="robots" content="[^"]*noindex/.test(read(file)) !== unlisted) {
      problems.push(`${file}: ${unlisted ? "the sitemap leaves it out, but it doesn't ask search engines to (noindex)" : "asks search engines to leave it out (noindex), but the sitemap lists it"}`);
    }
  }

  // The app links: Apple's file names the pages the apps open, and Android's is apps/app/public's.
  if (!has.has(APPLE_APP_LINKS) || read(APPLE_APP_LINKS) !== appleAppLinks(root)) problems.push(`${APPLE_APP_LINKS}: missing, or not the pages the apps open; finish the export again`);
  const androidLinks = join(root, "apps/app/public", ANDROID_APP_LINKS);
  if (!has.has(ANDROID_APP_LINKS) || !existsSync(androidLinks) || read(ANDROID_APP_LINKS) !== readFileSync(androidLinks, "utf8")) {
    problems.push(`${ANDROID_APP_LINKS}: not apps/app/public's`);
  }

  // Scripts, and the assets pages and scripts name, by addresses a browser asks for as they are,
  // which Cloudflare serves without a redirect. (Expo also exports a multi-resolution image's
  // other scales, close-icon@2x.png, which the web never names.)
  for (const file of list.filter((f) => f.startsWith("_expo/static/"))) {
    if (!file.split("/").every((part) => PLAIN_NAME.test(part))) problems.push(`${file}: Cloudflare would redirect its address to its percent-encoded form; finish the export (plainScriptNames)`);
  }
  for (const named of encodedAssetAddresses(dist)) problems.push(`${named}: Cloudflare would redirect it; export with ISLAM200QA_WEB_EXPORT=1 (apps/app/metro.config.js)`);

  // The Flutter app's service worker, as the site replaces it.
  const killSwitch = join(root, "apps/app/public/flutter_service_worker.js");
  if (existsSync(killSwitch) && (!has.has("flutter_service_worker.js") || read("flutter_service_worker.js") !== readFileSync(killSwitch, "utf8"))) {
    problems.push("flutter_service_worker.js: not apps/app/public's, which removes the Flutter app's service worker from browsers that have it");
  }

  // The lessons' media from MEDIA_URL, and nothing from this machine or a LAN.
  const scripts = list.filter((f) => f.startsWith("_expo/static/") && f.endsWith(".js"));
  if (!scripts.some((f) => read(f).includes(MEDIA_URL))) problems.push(`_expo/static: no script names ${MEDIA_URL}, where the lessons' media come from`);
  for (const file of list.filter((f) => /\.(js|html|css)$/.test(f))) {
    const local = [...new Set(read(file).match(LOCAL_URL) ?? [])];
    if (local.length) problems.push(`${file}: names ${local.join(", ")}; build without a LAN media server's EXPO_PUBLIC_MEDIA_URL`);
  }

  // How Cloudflare reads _headers.
  if (!existsSync(join(dist, "_headers"))) problems.push("_headers: missing; finish the export first");
  else {
    const headers = read("_headers");
    const rulesOf = new Set(list.map(rulePath));
    for (const path of immutablePaths(headers)) {
      if (/[*:]/.test(path)) problems.push(`_headers: ${path} caches every address it matches as immutable, the 404 page's too; name each file instead`);
      else if (!rulesOf.has(path)) problems.push(`_headers: ${path} is cached as immutable, but isn't a file of the export`);
    }
    const rules = headers.split("\n").filter((line) => line.trim() && !line.startsWith("#") && !/^\s/.test(line)).length;
    if (rules > MAX_RULES) problems.push(`_headers: ${rules} rules, more than Cloudflare's ${MAX_RULES}`);
  }

  for (const file of list) {
    const bytes = statSync(join(dist, file)).size;
    if (bytes > MAX_FILE_BYTES) problems.push(`${file}: ${bytes} bytes, over Cloudflare's 25 MiB for a file`);
  }
  if (list.length > MAX_FILES) problems.push(`${list.length} files, over Cloudflare's ${MAX_FILES}`);
  return problems;
}

function run(command: string, args: string[], cwd: string, env: Record<string, string> = {}) {
  console.log(`${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, { cwd, stdio: "inherit", env: { ...process.env, ...env } });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (import.meta.main) {
  if (!process.argv.includes("--no-build")) {
    run("bun", ["scripts/build-content.ts"], ROOT);
    run("bun", ["run", "export:web"], join(ROOT, "apps/app"), { EXPO_PUBLIC_MEDIA_URL: MEDIA_URL, ISLAM200QA_WEB_EXPORT: "1" });
    console.log(`web: ${finish(DIST)}`);
  }
  const problems = buildProblems();
  if (problems.length) {
    console.error(`apps/app/dist isn't ready to deploy:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`);
    process.exit(1);
  }
  console.log(`apps/app/dist is ready to deploy: ${buildFiles().length} files, every page at its address, media from ${MEDIA_URL}.`);
}
