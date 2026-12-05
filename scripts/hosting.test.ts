import { afterAll, describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { checkLive, LiveError, scripts, waitForBuild } from "./check-live.ts";
import { cloudflare, fakeBuild, FONT, HEADERS, page, removeFakeBuilds, SCALED, SCRIPT, SITE } from "./fake-site.ts";
import { appAddresses, buildFiles, hostingProblems, immutablePaths, pageAddress, PAGES, REVALIDATE, ROOT } from "./hosting.ts";

afterAll(removeFakeBuilds);

describe("immutablePaths", () => {
  it("lists the rules that cache as immutable, and only those", () => {
    expect(immutablePaths(HEADERS)).toEqual([`/${SCRIPT}`, `/${FONT}`, `/${SCALED.replace("@", "%40")}`]);
    expect(immutablePaths("/*\n  X-Frame-Options: DENY\n/a.js\n  cache-control: public, immutable\n# /b.js\n")).toEqual(["/a.js"]);
  });
});

describe("pageAddress", () => {
  it("is the address Workers serves a page at, and none for Expo's templates, group copies and the 404 page", () => {
    const addresses = ["index.html", "12.html", "en/privacy.html", "chapters/3.html", "en/index.html", "[id].html", "chapters/[id].html", "(tabs)/saved.html", "+not-found.html", "404.html", SCRIPT];
    expect(addresses.map(pageAddress)).toEqual(["/", "/12", "/en/privacy", "/chapters/3", "/en/", undefined, undefined, undefined, undefined, undefined, undefined]);
  });
});

describe("the app's addresses", () => {
  it("are its pages, the book's lessons and its chapters", () => {
    const { root } = fakeBuild();
    expect(appAddresses(root)).toEqual([...PAGES, "/intro", "/1", "/2", "/12", "/conclusion", "/chapters/1"]);
  });

  it("match the repository's book: every question from 1 to 223", () => {
    const addresses = appAddresses(ROOT);
    for (const address of ["/intro", "/1", "/223", "/conclusion", "/chapters/1"]) expect(addresses).toContain(address);
    expect(addresses.filter((a) => /^\/\d+$/.test(a))).toHaveLength(223);
  });
});

describe("hostingProblems", () => {
  it("finds nothing wrong with the export as Cloudflare serves it", async () => {
    const { root, dist } = fakeBuild();
    const { fetchFn, asked } = cloudflare(dist);
    expect(await hostingProblems(SITE, dist, fetchFn, root)).toEqual([]);
    // Every page at its address, every other file at its path, a shared link, and addresses that
    // aren't files; not Expo's templates, nor _headers, which Cloudflare reads instead of serving.
    for (const path of ["/", "/12", "/en/privacy", "/chapters/1", `/${SCRIPT}`, `/${SCALED.replace("@", "%40")}`, "/12?utm_source=share", "/no-such-page", "/_headers"]) {
      expect(asked).toContain(`${SITE}${path}`);
    }
    expect(buildFiles(dist)).not.toContain("_headers");
    expect(asked.some((url) => url.includes("[id]") || url.includes("(tabs)"))).toBe(false);
  });

  it("takes the live site's analytics beacon in the pages", async () => {
    const { root, dist } = fakeBuild();
    const beacon = `<script defer src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "x"}'></script>`;
    const html = { "content-type": "text/html; charset=utf-8", "cache-control": REVALIDATE, "x-content-type-options": "nosniff", "x-frame-options": "DENY", "referrer-policy": "strict-origin-when-cross-origin" };
    const { fetchFn } = cloudflare(dist, { "/12": { status: 200, body: page("/12").replace("</body>", `${beacon}</body>`), headers: html } });
    expect(await hostingProblems(SITE, dist, fetchFn, root)).toEqual([]);
  });

  it("reports a page or file that's missing, redirected, stale, mistyped or cached otherwise", async () => {
    const { root, dist } = fakeBuild();
    const { fetchFn } = cloudflare(dist, {
      "/privacy": { status: 307, headers: { location: "/privacy/" } },
      "/12": { status: 200, body: page("/1"), headers: { "content-type": "text/html", "cache-control": REVALIDATE } },
      [`/${SCRIPT}`]: { status: 200, body: "old", headers: { "content-type": "text/javascript", "cache-control": REVALIDATE } },
      "/favicon.svg": new Error("The operation timed out."),
    });
    const problems = await hostingProblems(SITE, dist, fetchFn, root);
    expect(problems).toEqual(
      expect.arrayContaining([
        "/privacy: HTTP 307 to /privacy/, not 200",
        expect.stringMatching(/^\/12: x-content-type-options none, .*not 12\.html$/),
        expect.stringMatching(new RegExp(`^/${SCRIPT.replace(/\//g, "\\/")}: Cache-Control ${REVALIDATE}, .*not this build's$`)),
        "/favicon.svg: The operation timed out.",
      ]),
    );
  });

  it("asks for the sitemap and the app-links files, and takes the zone's robots.txt ahead of the site's", async () => {
    const { root, dist } = fakeBuild();
    const robots = readFileSync(join(dist, "robots.txt"), "utf8");
    const text = { "content-type": "text/plain; charset=utf-8", "cache-control": REVALIDATE, "x-content-type-options": "nosniff", "x-frame-options": "DENY", "referrer-policy": "strict-origin-when-cross-origin" };
    const { fetchFn, asked } = cloudflare(dist, { "/robots.txt": { status: 200, body: `# Content signals\n\n${robots}`, headers: text } });
    expect(await hostingProblems(SITE, dist, fetchFn, root)).toEqual([]);
    for (const path of ["/sitemap.xml", "/robots.txt", "/.well-known/apple-app-site-association", "/.well-known/assetlinks.json"]) expect(asked).toContain(`${SITE}${path}`);
  });

  it("reports Apple's app-links file served as other than JSON, and a robots.txt that isn't the site's", async () => {
    const { root, dist } = fakeBuild();
    const headers = { "cache-control": REVALIDATE, "x-content-type-options": "nosniff", "x-frame-options": "DENY", "referrer-policy": "strict-origin-when-cross-origin" };
    const { fetchFn } = cloudflare(dist, {
      "/.well-known/apple-app-site-association": {
        status: 200,
        body: readFileSync(join(dist, ".well-known/apple-app-site-association"), "utf8"),
        headers: { ...headers, "content-type": "application/octet-stream" },
      },
      "/robots.txt": { status: 200, body: "User-agent: *\nDisallow: /\n", headers: { ...headers, "content-type": "text/plain" } },
    });
    expect(await hostingProblems(SITE, dist, fetchFn, root)).toEqual([
      "/.well-known/apple-app-site-association: Content-Type application/octet-stream",
      "/robots.txt: not this build's",
    ]);
  });

  it("reports an address that isn't a file answered with a page, as a single-page app's host would", async () => {
    const { root, dist } = fakeBuild();
    const { fetchFn } = cloudflare(dist, { "/no-such-page": { status: 200, body: page("/") } });
    expect(await hostingProblems(SITE, dist, fetchFn, root)).toContain("/no-such-page: HTTP 200, not 404");
  });

  it("reports a page the book has that the export lacks, and an immutable rule for an address that isn't a file", async () => {
    const { root, dist } = fakeBuild({ "2.html": null, _headers: `${HEADERS}\n/assets/gone.${"0".repeat(32)}.ttf\n  Cache-Control: public, max-age=31536000, immutable\n` });
    const problems = await hostingProblems(SITE, dist, cloudflare(dist).fetchFn, root);
    expect(problems).toContain("/2: the export has no page for it");
    expect(problems).toContain(`_headers caches /assets/gone.${"0".repeat(32)}.ttf as immutable, which isn't a file of the export`);
  });
});

describe("check-live", () => {
  const noWait = async () => {};

  it("reads the scripts a page loads", () => {
    expect(scripts(`<link rel="preload" href="/_expo/static/js/web/b.js"/><script src="/_expo/static/js/web/a.js"></script><script src="/x.js"></script>`)).toEqual([
      "/_expo/static/js/web/a.js",
      "/_expo/static/js/web/b.js",
    ]);
  });

  it("waits for the build's scripts on the home page, then checks the site", async () => {
    const { root, dist } = fakeBuild();
    let deployed = false;
    const { fetchFn } = cloudflare(dist);
    const switching = async (url: string) => {
      if (new URL(url).pathname === "/" && !deployed) {
        deployed = true;
        return new Response('<script src="/_expo/static/js/web/entry-old.js"></script>', { status: 200 });
      }
      return fetchFn(url);
    };
    expect(await checkLive(SITE, dist, switching, noWait, 3, root)).toBe(buildFiles(dist).length);
  });

  it("gives up after its tries, saying what it found", async () => {
    const { dist } = fakeBuild();
    const stale = async () => new Response('<script src="/_expo/static/js/web/entry-old.js"></script>', { status: 200 });
    const waiting = waitForBuild(SITE, dist, stale, noWait, 2);
    await expect(waiting).rejects.toThrow(LiveError);
    await expect(waiting).rejects.toThrow(`${SITE} still serves another build after 2 tries: / is a page loading /_expo/static/js/web/entry-old.js, not one loading /${SCRIPT}.`);
  });

  it("reports what's still wrong once the build is live", async () => {
    const { root, dist } = fakeBuild();
    const { fetchFn } = cloudflare(dist, { "/privacy": { status: 404 } });
    await expect(checkLive(SITE, dist, fetchFn, noWait, 2, root)).rejects.toThrow("/privacy: HTTP 404, not 200");
  });
});

describe("flutter_service_worker.js", () => {
  // The site's, in a stand-in for a browser updating the Flutter app's service worker to it.
  const source = readFileSync(join(ROOT, "apps/app/public/flutter_service_worker.js"), "utf8");

  it("takes the Flutter app's place at once, deletes its caches, unregisters itself and reloads the pages it had", async () => {
    const listeners: Record<string, (event: unknown) => void> = {};
    const done: string[] = [];
    const self = {
      addEventListener: (type: string, listener: (event: unknown) => void) => (listeners[type] = listener),
      skipWaiting: () => done.push("skip waiting"),
      registration: { unregister: async () => done.push("unregister") },
      clients: {
        matchAll: async (options: unknown) => {
          expect(options).toEqual({ type: "window" });
          return ["/", "/12"].map((path) => ({ url: SITE + path, navigate: async (url: string) => done.push(`reload ${url}`) }));
        },
      },
    };
    const caches = { keys: async () => ["flutter-app-manifest", "flutter-app-cache"], delete: async (name: string) => done.push(`delete ${name}`) };
    new Function("self", "caches", source)(self, caches);
    expect(Object.keys(listeners).sort()).toEqual(["activate", "install"]);
    listeners.install!({});
    let work: Promise<unknown> | undefined;
    listeners.activate!({ waitUntil: (promise: Promise<unknown>) => (work = promise) });
    await work;
    expect(done).toEqual(["skip waiting", "delete flutter-app-manifest", "delete flutter-app-cache", "unregister", `reload ${SITE}/`, `reload ${SITE}/12`]);
  });
});
