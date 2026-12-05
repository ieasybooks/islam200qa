// Checks of the site in a browser, past starting up (scripts/test-hosting.ts runs them against
// wrangler dev): moving between pages, the search field, /app, and the previews of shared links.
import { createRequire } from "node:module";
import type { Browser, BrowserContextOptions, Page } from "playwright";
import { OG_CARD, SITE } from "../apps/app/src/lib/site.ts";
import { STORES, type Store } from "../apps/app/src/lib/stores.ts";
import { ADDRESS } from "./store-qr.ts";

const PHONE: BrowserContextOptions = { viewport: { width: 400, height: 860 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const COMPUTER: BrowserContextOptions = { viewport: { width: 1280, height: 860 } };

async function withPage<T>(browser: Browser, options: BrowserContextOptions, site: string, use: (page: Page) => Promise<T>): Promise<T> {
  const context = await browser.newContext(options);
  // Only the site: a test never reaches the media host or a store.
  await context.route((url) => !url.href.startsWith(site), (route) => route.abort());
  try {
    return await use(await context.newPage());
  } finally {
    await context.close();
  }
}

/**
 * A move to another page draws it in the next frames, with nothing to fetch first. Expo splits
 * each route's code into its own script on the web unless asyncRoutes is off (app.json), and a
 * page whose script hadn't arrived showed nothing until it had.
 */
export async function moveProblems(browser: Browser, site: string): Promise<string[]> {
  return withPage(browser, PHONE, site, async (page) => {
    await page.goto(`${site}/`);
    await page.waitForLoadState("networkidle");
    const problems: string[] = [];
    for (const [to, heading] of [
      ["/chapters/1", "أول ما يجب على الإنسان والغاية من وجوده"],
      ["/3", "ما معنى العبد؟"],
    ] as const) {
      const fetched: string[] = [];
      const record = (r: { url: () => string }) => new URL(r.url()).pathname.startsWith("/_expo/") && fetched.push(new URL(r.url()).pathname);
      page.on("request", record);
      // Each frame until the page shows its heading: does the screen show any text?
      await page.evaluate(([to, heading]) => {
        const w = window as unknown as { empty: number; shown: boolean };
        w.empty = 0;
        w.shown = false;
        const showing = (e: Element) => (e as HTMLElement).offsetParent !== null && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
        const tick = () => {
          const texts = [...document.querySelectorAll("#root *")].filter(showing);
          if (texts.length < 2) w.empty++;
          // The page before may list the heading too: it counts once the address is the page's.
          if (location.pathname === to && texts.some((e) => e.textContent!.includes(heading))) w.shown = true;
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }, [to, heading] as const);
      const link = page.locator(`a[href="${to}"]:visible`).first();
      await link.scrollIntoViewIfNeeded();
      await link.click();
      const shown = await page.waitForFunction(() => (window as unknown as { shown: boolean }).shown, null, { timeout: 10_000 }).then(() => true, () => false);
      page.off("request", record);
      const empty = await page.evaluate(() => (window as unknown as { empty: number }).empty);
      if (!shown) problems.push(`moving to ${to}: the page never showed "${heading}"`);
      if (fetched.length) problems.push(`moving to ${to} fetched ${fetched.join(", ")} first`);
      if (empty) problems.push(`moving to ${to} showed an empty screen for ${empty} frames`);
    }
    return problems;
  });
}

/** The search field runs right to left, its placeholder too, as the page does. */
export async function searchProblems(browser: Browser, site: string): Promise<string[]> {
  return withPage(browser, PHONE, site, async (page) => {
    await page.goto(`${site}/search`);
    const field = page.getByPlaceholder("ابحث في الأسئلة والأجوبة");
    await field.waitFor();
    const direction = await field.evaluate((e) => getComputedStyle(e).direction);
    return direction === "rtl" ? [] : [`/search: the search field runs ${direction}, not right to left`];
  });
}

// Real browsers' user agents, with the touch points the devices report: Chromium's touch emulation reports one.
const DEVICES: [string, string, number, Store][] = [
  ["an iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1", 5, "appStore"],
  ["an iPad, whose Safari asks for the desktop site", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15", 5, "appStore"],
  ["an Android phone", "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36", 5, "googlePlay"],
  [
    "a Huawei phone",
    "Mozilla/5.0 (Linux; Android 10; NOH-NX9; HMSCore 6.15.0.302) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.5735.196 HuaweiBrowser/15.0.4.312 Mobile Safari/537.36",
    10,
    "appGallery",
  ],
];

const STORE_HOSTS = /^https:\/\/(apps\.apple\.com|play\.google\.com|appgallery\.huawei\.com)\//;
const JSQR = createRequire(import.meta.url).resolve("jsqr/dist/jsQR.js");

/**
 * /app: a phone goes on to its store in place of the page, so back leads to where it came from;
 * a computer gets the three stores' badges and a QR code of the page, which search engines leave out.
 */
export async function appPageProblems(browser: Browser, site: string): Promise<string[]> {
  const problems: string[] = [];
  for (const [device, userAgent, touchPoints, store] of DEVICES) {
    const context = await browser.newContext({ ...PHONE, userAgent });
    try {
      await context.addInitScript((n) => Object.defineProperty(Navigator.prototype, "maxTouchPoints", { get: () => n }), touchPoints);
      await context.route((url) => !url.href.startsWith(site), (route) =>
        STORE_HOSTS.test(route.request().url()) ? route.fulfill({ contentType: "text/html", body: "<title>store</title>" }) : route.abort(),
      );
      const page = await context.newPage();
      await page.goto(`${site}/about`);
      await page.goto(`${site}/app`, { waitUntil: "commit" });
      const went = await page.waitForURL(STORES[store], { timeout: 10_000 }).then(() => true, () => false);
      if (!went) {
        problems.push(`/app on ${device}: stayed at ${page.url()} rather than going to ${STORES[store]}`);
        continue;
      }
      await page.goBack();
      if (new URL(page.url()).pathname !== "/about") problems.push(`/app on ${device}: back led to ${page.url()}, not where the reader came from`);
    } finally {
      await context.close();
    }
  }
  problems.push(
    ...(await withPage(browser, COMPUTER, site, async (page) => {
      const found: string[] = [];
      await page.goto(`${site}/app`);
      await page.waitForLoadState("networkidle");
      if (new URL(page.url()).pathname !== "/app") found.push(`/app on a computer: went to ${page.url()}`);
      const links = await page.locator("a[aria-label^='تنزيل']").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
      if (JSON.stringify(links) !== JSON.stringify(Object.values(STORES))) found.push(`/app: the badges lead to ${links.join(", ") || "nothing"}, not the three stores`);
      for (const img of await page.locator("a[aria-label^='تنزيل'] img").all()) {
        if (!(await img.evaluate((e) => (e as HTMLImageElement).complete && (e as HTMLImageElement).naturalWidth > 0))) found.push(`/app: a badge's image didn't load`);
      }
      const robots = await page.locator('meta[name="robots"]').first().getAttribute("content", { timeout: 1_000 }).catch(() => null);
      if (robots !== "noindex") found.push("/app: search engines aren't told to leave it out");
      // What the QR code says, read from what the browser drew.
      const qr = page.getByRole("img", { name: /رمز QR/ });
      if (!(await qr.isVisible())) found.push("/app: no QR code on a wide window");
      else {
        const png = (await qr.screenshot()).toString("base64");
        await page.addScriptTag({ path: JSQR });
        const read = await page.evaluate(async (src) => {
          const img = new Image();
          img.src = `data:image/png;base64,${src}`;
          await img.decode();
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const context = canvas.getContext("2d")!;
          context.drawImage(img, 0, 0);
          const { data, width, height } = context.getImageData(0, 0, img.width, img.height);
          type Read = (d: Uint8ClampedArray, w: number, h: number) => { data: string } | null;
          return (window as unknown as { jsQR: Read }).jsQR(data, width, height)?.data ?? null;
        }, png);
        if (read !== ADDRESS) found.push(`/app: the QR code reads ${JSON.stringify(read)}, not ${ADDRESS}`);
      }
      return found;
    })),
  );
  return problems;
}

/** A shared link shows a large image: a lesson's poster, or the app's banner for any other page, which the site serves. */
export async function previewProblems(site: string): Promise<string[]> {
  const problems: string[] = [];
  const card = `${SITE}${OG_CARD.path}`;
  for (const [path, image] of [
    ["/", card],
    ["/chapters/1", card],
    ["/about", card],
    ["/app", card],
    ["/14", "https://islam200qa-media.ieasybooks.com/14/poster.jpg"],
  ] as const) {
    const html = await (await fetch(`${site}${path}`)).text();
    const meta = (key: string) => html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`))?.[1];
    if (meta("og:image") !== image) problems.push(`${path}: og:image is ${meta("og:image") ?? "missing"}, not ${image}`);
    if (!meta("og:image:width") || !meta("og:image:height") || !meta("og:image:alt")) problems.push(`${path}: og:image has no size or alt`);
    if (meta("twitter:card") !== "summary_large_image") problems.push(`${path}: twitter:card is ${meta("twitter:card") ?? "missing"}`);
  }
  const served = await fetch(`${site}${OG_CARD.path}`);
  await served.arrayBuffer();
  if (!served.ok || served.headers.get("content-type") !== "image/png") problems.push(`${OG_CARD.path}: HTTP ${served.status}, ${served.headers.get("content-type")}`);
  return problems;
}
