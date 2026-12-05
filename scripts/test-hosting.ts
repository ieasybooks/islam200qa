// Checks the export as Cloudflare serves it, on this machine: wrangler dev (wrangler.jsonc) on a
// free loopback port, without Cloudflare credentials. Build it first (bun run web:build).
//
//   bun scripts/test-hosting.ts            (bun run web:test)
//   bun scripts/test-hosting.ts --online   (let the pages reach the media host too, and list it)
//
// 1. Everything scripts/hosting.ts expects: every page and file, the sitemap and the app-links
//    files among them, and the not-found page for addresses that aren't files.
// 2. Headless Chromium opens /, /privacy and a question, each in a fresh profile, and waits for
//    the app to start. No script fails, every request to the site succeeds, the fonts load from
//    it, and the only other host asked is the media host, for a lesson's poster: requests to it
//    are blocked unless --online.
// 3. Past starting up (scripts/page-checks.ts): moving between pages draws the next one at once,
//    the search field runs right to left, /app sends phones on to their stores and shows
//    computers the badges and a QR code, each page names the preview a shared link shows, and
//    phones' browsers are offered the app: the app bar, or Safari's own banner.
// 4. A visitor of the Flutter app: a page its service worker controls, with its cache, gets the
//    site's flutter_service_worker.js as an update, which deletes the cache, unregisters itself
//    and reloads the page.
import { spawn } from "node:child_process";
import { createServer, type AddressInfo } from "node:net";
import { join } from "node:path";
import { chromium, type Browser } from "playwright";
import { hostingProblems, MEDIA_URL, ROOT } from "./hosting.ts";
import { appBannerProblems, appPageProblems, moveProblems, previewProblems, searchProblems } from "./page-checks.ts";

// The home page, a page of the site's own, and a question with its poster.
export const PAGES = ["/", "/privacy", "/12"];

async function freePort(): Promise<number> {
  const socket = createServer();
  await new Promise<void>((done) => socket.listen(0, "127.0.0.1", done));
  const { port } = socket.address() as AddressInfo;
  await new Promise<void>((done) => socket.close(() => done()));
  return port;
}

/** Starts wrangler dev; resolves with its address and a function that stops it. */
async function serve(): Promise<{ site: string; stop: () => Promise<void> }> {
  const port = await freePort();
  const site = `http://127.0.0.1:${port}`;
  const server = spawn(
    join(ROOT, "node_modules/.bin/wrangler"),
    ["dev", "--local", "--ip", "127.0.0.1", "--port", String(port), "--inspector-port", "0"],
    { cwd: ROOT, env: { ...process.env, WRANGLER_SEND_METRICS: "false" }, stdio: ["ignore", "pipe", "pipe"] },
  );
  let logs = "";
  let failed: Error | undefined;
  server.stdout.on("data", (chunk) => (logs += chunk));
  server.stderr.on("data", (chunk) => (logs += chunk));
  server.on("error", (error) => (failed = error));
  const stopped = new Promise<void>((done) => server.on("close", () => done()));
  const stop = async () => {
    server.kill("SIGTERM");
    const force = setTimeout(() => server.kill("SIGKILL"), 5_000);
    await stopped;
    clearTimeout(force);
  };
  for (let i = 0; i < 240; i++) {
    if (failed) throw failed;
    if (server.exitCode !== null) throw new Error(`wrangler dev exited:\n${logs}`);
    try {
      const response = await fetch(`${site}/`, { signal: AbortSignal.timeout(1_000) });
      await response.arrayBuffer();
      if (response.ok) return { site, stop };
    } catch {
      // Still starting.
    }
    await new Promise((done) => setTimeout(done, 250));
  }
  await stop();
  throw new Error(`wrangler dev didn't start:\n${logs}`);
}

/** Opens path in a fresh profile and records what it asks for until the app has started and the network has settled. */
async function open(browser: Browser, site: string, path: string, online: boolean) {
  const context = await browser.newContext();
  const requests: string[] = [];
  const failures: string[] = [];
  const errors: string[] = [];
  try {
    const page = await context.newPage();
    page.on("request", (request) => requests.push(request.url()));
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", (response) => {
      if (response.url().startsWith(`${site}/`) && response.status() >= 400) failures.push(`${response.url()}: HTTP ${response.status()}`);
    });
    page.on("requestfailed", (request) => {
      if (request.url().startsWith(`${site}/`)) failures.push(`${request.url()}: ${request.failure()?.errorText}`);
    });
    if (!online) await context.route((url) => !url.href.startsWith(site), (route) => route.abort());
    await page.goto(site + path);
    await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => {});
    // The app has started once it has drawn the page with the interface's font.
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/"/g, ""));
    });
    return { requests, failures, errors, fonts };
  } finally {
    await context.close();
  }
}

export async function pageProblems(browser: Browser, site: string, online = false): Promise<{ problems: string[]; report: string[] }> {
  const problems: string[] = [];
  const report: string[] = [];
  const media = new URL(MEDIA_URL).host;
  for (const path of PAGES) {
    const { requests, failures, errors, fonts } = await open(browser, site, path, online);
    for (const error of errors) problems.push(`${path}: a script failed: ${error}`);
    for (const failure of failures) problems.push(`${path}: ${failure}`);
    if (!fonts.includes("IBMPlexSansArabic_400Regular")) problems.push(`${path}: the interface's font didn't load (loaded: ${fonts.join(", ") || "none"})`);
    const onSite = (url: string) => url.startsWith(`${site}/`) || url.startsWith("data:") || url.startsWith("blob:");
    const elsewhere = [...new Set(requests.filter((url) => !onSite(url)).map((url) => new URL(url).host))].sort();
    for (const host of elsewhere.filter((h) => h !== media)) problems.push(`${path}: asked ${host}, which the site doesn't use`);
    report.push(`${path}: ${requests.length} requests, to ${elsewhere.length ? `the site and ${elsewhere.join(", ")}${online ? "" : " (blocked)"}` : "the site only"}; fonts ${fonts.join(", ")}`);
  }
  return { problems, report };
}

// The Flutter app's service worker, as far as it matters here: it takes the pages it opens and
// keeps the app's files in its cache.
const FLUTTER_WORKER = `
self.addEventListener("install", (event) => { self.skipWaiting(); event.waitUntil(caches.open("flutter-app-cache").then((c) => c.put("/main.dart.js", new Response("main")))); });
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
`;

/** A visitor of the Flutter app comes back: the site's flutter_service_worker.js must take its service worker away. */
export async function killSwitchProblems(browser: Browser, site: string): Promise<string[]> {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    let flutter = true;
    await context.route("**/flutter_service_worker.js*", (route) =>
      flutter ? route.fulfill({ contentType: "text/javascript", body: FLUTTER_WORKER }) : route.continue(),
    );
    await page.goto(`${site}/`);
    await page.evaluate(() => navigator.serviceWorker.register("/flutter_service_worker.js?v=1"));
    const controlled = await page
      .waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15_000 })
      .then(() => true, () => false);
    if (!controlled) return ["the stand-in for the Flutter app's service worker never took the page, so the update couldn't be tried"];
    let reloads = 0;
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) reloads++;
    });
    flutter = false;
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r?.update())).catch(() => {});
    for (let i = 0; i < 60; i++) {
      await page.waitForTimeout(250);
      const state = await page
        .evaluate(async () => ({ workers: (await navigator.serviceWorker.getRegistrations()).length, caches: (await caches.keys()).length }))
        .catch(() => undefined);
      if (state && state.workers === 0 && state.caches === 0 && reloads > 0) return [];
      if (i === 59) {
        return [
          `/flutter_service_worker.js: after the update, ${state ? `${state.workers} service workers and ${state.caches} caches are left` : "the page didn't answer"}, and the page reloaded ${reloads} times`,
        ];
      }
    }
    return [];
  } finally {
    await context.close();
  }
}

if (import.meta.main) {
  const online = process.argv.includes("--online");
  const { site, stop } = await serve();
  let failed = false;
  try {
    const problems = await hostingProblems(site);
    if (problems.length) {
      failed = true;
      console.error(`Cloudflare (wrangler dev) doesn't serve apps/app/dist as expected:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    } else {
      console.log("Hosting: every page, every file and the not-found page are served as expected.");
    }
    const browser = await chromium.launch();
    try {
      const pages = await pageProblems(browser, site, online);
      for (const line of pages.report) console.log(`  ${line}`);
      if (pages.problems.length) {
        failed = true;
        console.error(`The pages don't start as they should:\n${pages.problems.map((p) => `  - ${p}`).join("\n")}`);
      } else {
        console.log(`Pages: the app starts, with its fonts from the site and nothing else but ${new URL(MEDIA_URL).host}.`);
      }
      const behaviour = [
        ...(await moveProblems(browser, site)),
        ...(await searchProblems(browser, site)),
        ...(await appPageProblems(browser, site)),
        ...(await previewProblems(site)),
        ...(await appBannerProblems(browser, site)),
      ];
      if (behaviour.length) {
        failed = true;
        console.error(`The pages don't behave as they should:\n${behaviour.map((p) => `  - ${p}`).join("\n")}`);
      } else {
        console.log("Moves draw the next page at once, search runs right to left, /app leads to the stores, links preview with an image, and phones are offered the app.");
      }
      const kill = await killSwitchProblems(browser, site);
      if (kill.length) {
        failed = true;
        console.error(`The Flutter app's service worker stays:\n${kill.map((p) => `  - ${p}`).join("\n")}`);
      } else {
        console.log("Flutter's service worker: replaced, its cache deleted, unregistered, and the page reloaded.");
      }
    } finally {
      await browser.close();
    }
  } finally {
    await stop();
  }
  if (failed) process.exit(1);
}
