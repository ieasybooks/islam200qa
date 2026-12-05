import { afterAll, describe, expect, it } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { APPLE_APP_LINKS } from "./app-links.ts";
import { fakeBuild, FILES, H, page, removeFakeBuilds, SCRIPT } from "./fake-site.ts";
import { MEDIA_URL } from "./hosting.ts";
import {
  buildProblems,
  changedHashedFiles,
  encodedAssetAddresses,
  finish,
  hashedContents,
  headersFor,
  MAX_RULES,
  pagesWithoutSlash,
  plainScriptNames,
  trimFontPreloads,
} from "./web-build.ts";

const scratch = mkdtempSync(join(tmpdir(), "islam200qa-web-build-"));
afterAll(() => {
  rmSync(scratch, { recursive: true, force: true });
  removeFakeBuilds();
});

function dist(files: Record<string, string>): string {
  const dir = mkdtempSync(join(scratch, "dist-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

const EVERY = "/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: strict-origin-when-cross-origin";

describe("headersFor", () => {
  it("gives every answer its headers, caches each hashed file as immutable by its own rule with its URL's encoding, and serves loaders as JSON", () => {
    const d = dist({
      [`_expo/static/js/web/[id]-${H}.js`]: "",
      [`assets/x/close-icon.${H}@4x.png`]: "",
      "index.html": "",
      "_expo/loaders/12": "{}",
    });
    expect(headersFor(d)).toEqual({
      hashed: 2,
      text:
        [
          EVERY,
          "/_expo/loaders/*\n  Content-Type: application/json; charset=utf-8",
          `/_expo/static/js/web/%5Bid%5D-${H}.js\n  Cache-Control: public, max-age=31536000, immutable`,
          `/assets/x/close-icon.${H}%404x.png\n  Cache-Control: public, max-age=31536000, immutable`,
        ].join("\n\n") + "\n",
    });
  });

  it("refuses a file without a hash where hashed files go", () => {
    expect(() => headersFor(dist({ "assets/logo.png": "" }))).toThrow("files without a content hash in their names, which can't be cached as immutable: assets/logo.png");
  });

  it("refuses more rules than Cloudflare reads", () => {
    const files = Object.fromEntries(Array.from({ length: MAX_RULES }, (_, i) => [`assets/a${i}.${H}.png`, ""]));
    expect(() => headersFor(dist(files))).toThrow(`${MAX_RULES + 1} header rules, over Cloudflare's ${MAX_RULES}`);
  });
});

describe("pagesWithoutSlash", () => {
  it("moves each folder's home page beside its folder, and leaves the root, group copies and taken names alone", () => {
    const d = dist({
      "index.html": "home",
      "en/index.html": "en home",
      "(tabs)/index.html": "group copy",
      "en/privacy.html": "privacy",
      "chapters.html": "chapters",
      "chapters/index.html": "shadowed",
      "[id]/index.html": "fallback",
    });
    expect(pagesWithoutSlash(d)).toEqual(["en.html"]);
    expect(readFileSync(join(d, "en.html"), "utf8")).toBe("en home");
    expect(existsSync(join(d, "en/index.html"))).toBe(false);
    for (const kept of ["index.html", "(tabs)/index.html", "en/privacy.html", "chapters/index.html", "[id]/index.html"]) expect(existsSync(join(d, kept)), kept).toBe(true);
    expect(pagesWithoutSlash(d)).toEqual([]);
  });
});

describe("plainScriptNames", () => {
  const OTHER = "fedcba9876543210fedcba9876543210";

  it("renames a route's script, then the script naming it under its new content's hash, then the pages", () => {
    const d = dist({
      [`_expo/static/js/web/[id]-${H}.js`]: "route",
      [`_expo/static/js/web/entry-${OTHER}.js`]: `var chunks={"1":"/_expo/static/js/web/[id]-${H}.js"};`,
      [`_expo/static/js/web/__common-${OTHER}.js`]: "common",
      "12.html": `<link rel="preload" href="/_expo/static/js/web/[id]-${H}.js"/><script src="/_expo/static/js/web/entry-${OTHER}.js"></script>`,
    });
    const renamed = plainScriptNames(d);
    const names = readdirSync(join(d, "_expo/static/js/web")).sort();
    const entry = names.find((n) => n.startsWith("entry-"))!;
    expect(entry).not.toBe(`entry-${OTHER}.js`);
    expect(names).toEqual([`__common-${OTHER}.js`, `_id_-${H}.js`, entry].sort());
    expect(renamed).toEqual([
      [`/_expo/static/js/web/[id]-${H}.js`, `/_expo/static/js/web/_id_-${H}.js`],
      [`/_expo/static/js/web/entry-${OTHER}.js`, `/_expo/static/js/web/${entry}`],
    ]);
    expect(readFileSync(join(d, "_expo/static/js/web", entry), "utf8")).toBe(`var chunks={"1":"/_expo/static/js/web/_id_-${H}.js"};`);
    expect(readFileSync(join(d, "12.html"), "utf8")).toBe(`<link rel="preload" href="/_expo/static/js/web/_id_-${H}.js"/><script src="/_expo/static/js/web/${entry}"></script>`);
    expect(plainScriptNames(d)).toEqual([]);
  });
});

describe("encodedAssetAddresses", () => {
  const FONT = `/assets/__node_modules/.bun/@expo-google-fonts+amiri-quran@0.4.1/node_modules/@expo-google-fonts/amiri-quran/400Regular/AmiriQuran_400Regular.${H}.ttf`;
  const PLAIN = `/assets/__node_modules/.bun/_expo-google-fonts_amiri-quran_0.4.1/node_modules/_expo-google-fonts/amiri-quran/400Regular/AmiriQuran_400Regular.${H}.ttf`;

  it("passes an export whose pages and scripts name assets by plain addresses", () => {
    const d = dist({
      [PLAIN.slice(1)]: "font",
      // A multi-resolution image's other scales: Expo exports them, and the web names only the first.
      [`assets/x/close-icon.${H}@2x.png`]: "png",
      "12.html": `<link rel="preload" href="${PLAIN}" as="font"/><style>@font-face{src:url("${PLAIN}")}</style>`,
      [`_expo/static/js/web/entry-${H}.js`]: `var a={uri:"${PLAIN}"},b="/assets/?unstable_path=./x@y";`,
    });
    expect(encodedAssetAddresses(d)).toEqual([]);
  });

  it("reports each page and script naming an asset by an address Cloudflare would redirect", () => {
    const d = dist({
      [FONT.slice(1)]: "font",
      "12.html": `<link rel="preload" href="${FONT}" as="font"/>`,
      [`_expo/static/js/web/entry-${H}.js`]: `var a={uri:"${FONT}"};`,
    });
    expect(encodedAssetAddresses(d)).toEqual([`12.html: ${FONT}`, `_expo/static/js/web/entry-${H}.js: ${FONT}`]);
  });
});

describe("changedHashedFiles", () => {
  it("reports a hashed file whose bytes changed or that went, and nothing for pages", () => {
    const d = dist({ [`_expo/static/js/web/entry-${H}.js`]: "entry", [`assets/x/logo.${H}.png`]: "png", "index.html": "home" });
    const before = hashedContents(d);
    writeFileSync(join(d, "index.html"), "home, with fewer preloads");
    expect(changedHashedFiles(d, before)).toEqual([]);
    writeFileSync(join(d, `_expo/static/js/web/entry-${H}.js`), "entry, rewritten");
    rmSync(join(d, `assets/x/logo.${H}.png`));
    expect(changedHashedFiles(d, before)).toEqual([`_expo/static/js/web/entry-${H}.js`, `assets/x/logo.${H}.png`]);
  });
});

describe("trimFontPreloads", () => {
  const preload = (f: string) => `<link rel="preload" href="/assets/${f}.ttf" as="font" crossorigin=""/>`;
  const html = (body: string) =>
    `<head>${preload("Plex")}${preload("Naskh")}${preload("Quran")}<style id="react-native-stylesheet">.r-a{font-family:NotoNaskhArabic_400Regular;}.r-b{font-family:AmiriQuran_400Regular;}</style></head>` +
    `<body>${body}<style id="expo-generated-fonts">@font-face{font-family:"IBMPlexSansArabic_400Regular";src:url("/assets/Plex.ttf")}
@font-face{font-family:"NotoNaskhArabic_400Regular";src:url("/assets/Naskh.ttf")}
@font-face{font-family:"AmiriQuran_400Regular";src:url("/assets/Quran.ttf")}</style></body>`;

  it("keeps the preloads of the faces the markup draws with, inline or through a class it uses", () => {
    const trimmed = trimFontPreloads(html(`<div style="font-family:IBMPlexSansArabic_400Regular">سؤال</div><div class="css-x r-a">جواب</div>`));
    expect(trimmed).toContain(preload("Plex"));
    expect(trimmed).toContain(preload("Naskh"));
    expect(trimmed).not.toContain(preload("Quran"));
    expect(trimmed).toContain('font-family:"AmiriQuran_400Regular"');
  });
});

describe("finish", () => {
  it("makes the 404 page, the sitemap, Apple's app-links file, plain script names and _headers, and leaves an export ready to deploy", () => {
    const { root, dist } = fakeBuild({
      "404.html": null,
      "sitemap.xml": null,
      [APPLE_APP_LINKS]: null,
      _headers: null,
      [`_expo/static/js/web/[id]-${H}.js`]: "route",
      "12.html": `${page("/12")}<script src="/_expo/static/js/web/[id]-${H}.js"></script>`,
    });
    expect(finish(dist, root)).toBe(
      `1 scripts renamed to plain names, 0 font preloads of faces pages don't draw with dropped, 404.html, the sitemap, Apple's app-links file, no pages moved, and immutable caching for 4 hashed files`,
    );
    expect(readFileSync(join(dist, "404.html"), "utf8")).toBe(FILES["+not-found.html"]!);
    expect(readFileSync(join(dist, "sitemap.xml"), "utf8")).toBe(FILES["sitemap.xml"]!);
    expect(JSON.parse(readFileSync(join(dist, APPLE_APP_LINKS), "utf8")).applinks.details[0].appIDs).toEqual(["KJ597HLVMB.com.ieasybooks.islam200qa"]);
    const headers = readFileSync(join(dist, "_headers"), "utf8");
    expect(headers).toStartWith(EVERY);
    expect(headers).toContain(`/${APPLE_APP_LINKS}\n  Content-Type: application/json\n`);
    expect(buildProblems(dist, root)).toEqual([]);
  });
});

describe("buildProblems", () => {
  it("passes a finished export", () => {
    const { root, dist } = fakeBuild();
    expect(buildProblems(dist, root)).toEqual([]);
  });

  it("refuses _redirects, a missing 404 page, and a page the book has that's missing", () => {
    const { root, dist } = fakeBuild({ _redirects: "/*    /index.html    200", "404.html": null, "intro.html": null });
    expect(buildProblems(dist, root)).toEqual([
      "_redirects: Cloudflare would apply it before serving any file",
      "404.html: missing; Workers would answer an unknown address with an empty 404",
      "/intro: no page in the export",
    ]);
  });

  it("refuses a sitemap that isn't the site's pages, a robots.txt that doesn't name it, and a page that says otherwise than the sitemap", () => {
    const { root, dist } = fakeBuild({
      "sitemap.xml": FILES["sitemap.xml"]!.replace(/  <url>\n    <loc>[^<]*\/12<\/loc>\n  <\/url>\n/, ""),
      "robots.txt": "User-agent: *\nAllow: /\n",
      "saved.html": page("/saved"),
      "12.html": page("/12").replace("<head>", '<head><meta name="robots" content="noindex"/>'),
    });
    expect(buildProblems(dist, root)).toEqual([
      "robots.txt: doesn't name https://islam200qa.ieasybooks.com/sitemap.xml",
      "sitemap.xml: not the site's pages; finish the export again",
      "saved.html: the sitemap leaves it out, but it doesn't ask search engines to (noindex)",
      "12.html: asks search engines to leave it out (noindex), but the sitemap lists it",
    ]);
  });

  it("refuses app-links files that aren't the pages the apps open, or apps/app/public's", () => {
    const { root, dist } = fakeBuild({ [APPLE_APP_LINKS]: '{"applinks":{"details":[]}}\n', ".well-known/assetlinks.json": null });
    expect(buildProblems(dist, root)).toEqual([
      ".well-known/apple-app-site-association: missing, or not the pages the apps open; finish the export again",
      ".well-known/assetlinks.json: not apps/app/public's",
    ]);
  });

  it("refuses a page Workers would redirect to its folder's address", () => {
    const { root, dist } = fakeBuild({ "en/index.html": page("/en") });
    expect(buildProblems(dist, root)).toEqual(["en/index.html: Workers would redirect /en to /en/; serve it as en.html"]);
  });

  it("refuses an export that would keep the Flutter app's service worker", () => {
    const { root, dist } = fakeBuild({ "flutter_service_worker.js": "const RESOURCES = {};" });
    expect(buildProblems(dist, root)).toEqual([expect.stringMatching(/^flutter_service_worker\.js: not apps\/app\/public's/)]);
  });

  it("refuses media from a LAN server, or from no media host at all", () => {
    const lan = fakeBuild({ [SCRIPT]: `var media="http://192.168.100.12:8790";` });
    expect(buildProblems(lan.dist, lan.root)).toEqual([
      `_expo/static: no script names ${MEDIA_URL}, where the lessons' media come from`,
      `${SCRIPT}: names http://192.168.100.12:8790; build without a LAN media server's EXPO_PUBLIC_MEDIA_URL`,
    ]);
  });

  it("refuses a script by a name Cloudflare would redirect, and an immutable rule for every address it matches", () => {
    const { root, dist } = fakeBuild({ [`_expo/static/js/web/[id]-${H}.js`]: "route", _headers: `${FILES._headers}\n/_expo/*\n  Cache-Control: public, max-age=31536000, immutable\n` });
    expect(buildProblems(dist, root)).toEqual([
      `_expo/static/js/web/[id]-${H}.js: Cloudflare would redirect its address to its percent-encoded form; finish the export (plainScriptNames)`,
      "_headers: /_expo/* caches every address it matches as immutable, the 404 page's too; name each file instead",
    ]);
  });
});
