// Checks of the site in a browser, past starting up (scripts/test-hosting.ts runs them against
// wrangler dev): moving between pages, the search field, /app, the previews of shared links, and
// the app bar on phones' browsers.
import { createRequire } from "node:module";
import type { Browser, BrowserContext, BrowserContextOptions, Page } from "playwright";
import { APP_PATH, OG_CARD, SITE } from "../apps/app/src/lib/site.ts";
import { APP_STORE_ID, STORES, type Store } from "../apps/app/src/lib/stores.ts";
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

const BAR_UA = {
  android: DEVICES[2]![1],
  androidFacebook:
    "Mozilla/5.0 (Linux; Android 14; SM-S921B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0.0.40.109;]",
  huawei: DEVICES[3]![1],
  harmonyNext:
    "Mozilla/5.0 (Phone; OpenHarmony 6.0; Android 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36 ArkWeb/6.0.0.130 Mobile HuaweiBrowser/5.1.12.351",
  iphoneSafari: DEVICES[0]![1],
  iphoneChrome:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/142.0.7444.77 Mobile/15E148 Safari/604.1",
};
const LESSON = "/12";
const intent = (path: string) =>
  `intent://${path}#Intent;scheme=islam200qa;package=com.easybooks.islam200qa;S.browser_fallback_url=${encodeURIComponent(STORES.googlePlay)};end`;

/** A phone's browser, with the touch points a real one reports, that reaches only the site. */
async function phone(browser: Browser, site: string, userAgent: string, touchPoints = 5, options: BrowserContextOptions = {}) {
  const context = await browser.newContext({ userAgent, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...options });
  // A bar that isn't there fails its check at once, not after Playwright's half a minute.
  context.setDefaultTimeout(5_000);
  await context.addInitScript((n) => Object.defineProperty(Navigator.prototype, "maxTouchPoints", { get: () => n }), touchPoints);
  await context.route((url) => !url.href.startsWith(site), (route) => route.abort());
  return context;
}

const rootTop = (page: Page) => page.locator("#root").evaluate((e) => Math.round(e.getBoundingClientRect().top));
const barBox = (page: Page) => page.locator("#app-banner").boundingBox();
const started = (page: Page) => page.waitForFunction(() => (document.getElementById("root")?.innerText ?? "").trim().length > 40, null, { timeout: 15_000 });

/**
 * The app bar: a phone's browser gets a bar above the page that opens the app at the page, or its
 * store (lib/stores appBanner); Safari on iPhones and iPads gets Apple's banner instead, which opens
 * the app at the page. Computers, HarmonyOS NEXT, an installed web app and /app get neither.
 */
export async function appBannerProblems(browser: Browser, site: string): Promise<string[]> {
  const problems: string[] = [];
  const bar = (page: Page) => page.locator("#app-banner");
  const open = (page: Page) => bar(page).getByRole("link");

  /** Runs a check with its own browser, which it closes; a step that fails ends it as a problem. */
  async function check(what: string, context: BrowserContext, run: (page: Page) => Promise<void>) {
    try {
      await run(await context.newPage());
    } catch (error) {
      problems.push(`${what}: ${(error as Error).message.split("\n")[0]}`);
    } finally {
      await context.close();
    }
  }

  // Android: the bar, drawn before the app's scripts run, at the top with the page below it.
  await check("the app bar on Android", await phone(browser, site, BAR_UA.android), async (page) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const held: (() => Promise<void>)[] = [];
    let holding = true;
    await page.route("**/_expo/static/js/**", (route) => (holding ? held.push(() => route.continue()) : route.continue()));
    await page.goto(`${site}${LESSON}?t=30`, { waitUntil: "commit" });
    await started(page);
    const early = { visible: await bar(page).isVisible(), top: await rootTop(page), href: await open(page).getAttribute("href") };
    if (!early.visible || early.top !== 60) problems.push(`the app bar on Android: before the app's scripts, ${early.visible ? `the page starts at ${early.top}px, not below the bar` : "no bar"}`);
    if (early.href !== intent("12?t=30")) problems.push(`the app bar on Android: Open goes to ${early.href}, not the app at ${LESSON}?t=30`);
    holding = false;
    for (const go of held) await go();
    await page.waitForLoadState("networkidle");
    const box = await barBox(page);
    if (JSON.stringify(box) !== JSON.stringify({ x: 0, y: 0, width: 390, height: 60 })) problems.push(`the app bar on Android: at ${JSON.stringify(box)} once the app runs, not across the top`);
    if ((await rootTop(page)) !== 60) problems.push("the app bar on Android: the app covers it once it runs");
    const bottom = await page.locator("#root").evaluate((e) => e.getBoundingClientRect().bottom);
    if (bottom > 844) problems.push(`the app bar on Android: pushes the page's bottom ${bottom - 844}px off screen`);
    const name = await bar(page).getAttribute("aria-label");
    const texts = { name: await bar(page).locator("strong").textContent(), open: await open(page).textContent(), close: await bar(page).locator("button").getAttribute("aria-label") };
    if (name !== "شاهد الدروس واستمع إليها في التطبيق" || texts.name !== "الإسلام في ٢٠٠ سؤال وجواب" || texts.open !== "فتح" || texts.close !== "إغلاق") {
      problems.push(`the app bar on Android: says ${JSON.stringify({ label: name, ...texts })}`);
    }
    // Its words fit, without ellipses.
    const cut = await bar(page).locator("strong, span").evaluateAll((es) => es.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent));
    if (cut.length) problems.push(`the app bar on Android: cuts ${cut.join(", ")}`);
    if (!(await bar(page).locator("img").evaluate((img) => (img as HTMLImageElement).naturalWidth > 0))) problems.push("the app bar on Android: the icon didn't load");
    // Moved on within the site, Open follows, and pauses the page's player.
    await page.evaluate(() => {
      const w = window as unknown as { pauses: number };
      w.pauses = 0;
      const pause = HTMLMediaElement.prototype.pause;
      HTMLMediaElement.prototype.pause = function () {
        w.pauses++;
        return pause.call(this);
      };
      history.pushState(null, "", "/chapters/1");
      document.querySelector("#app-banner a")!.addEventListener("click", (e) => e.preventDefault());
    });
    await open(page).click();
    if ((await open(page).getAttribute("href")) !== intent("chapters/1")) problems.push("the app bar on Android: Open doesn't follow the reader to another page");
    if (!(await page.evaluate(() => (window as unknown as { pauses: number }).pauses))) problems.push("the app bar on Android: Open doesn't pause the player");
    // × hides it for the visit, and the page takes its room back; it's back on the next visit.
    await page.goto(`${site}${LESSON}`);
    await page.waitForLoadState("networkidle");
    await bar(page).getByRole("button", { name: "إغلاق" }).click();
    if ((await bar(page).isVisible()) || (await rootTop(page)) !== 0) problems.push("the app bar on Android: × doesn't hide it, or the page doesn't move up");
    await page.locator(`a[href="/13"]:visible`).first().click();
    await page.waitForURL(/\/13$/);
    if (await bar(page).isVisible()) problems.push("the app bar on Android: back after × on the next page");
    await page.reload();
    if (!(await bar(page).isVisible())) problems.push("the app bar on Android: gone on the next visit after ×");
    for (const error of errors) problems.push(`the app bar on Android: a script failed: ${error}`);
  });

  // The night theme, as the phone has it.
  await check("the app bar at night", await phone(browser, site, BAR_UA.android, 5, { colorScheme: "dark" }), async (page) => {
    await page.goto(`${site}${LESSON}`);
    const background = await bar(page).evaluate((e) => getComputedStyle(e).backgroundColor);
    if (background !== "rgb(29, 26, 23)") problems.push(`the app bar at night: background ${background}, not the night theme's cards`);
  });

  // Other phones' Open goes to the store page, which opens the app when it's there.
  for (const [device, userAgent, store, touchPoints] of [
    ["Chrome on an iPhone", BAR_UA.iphoneChrome, STORES.appStore, 5],
    ["Facebook's browser on Android", BAR_UA.androidFacebook, STORES.googlePlay, 5],
    ["Huawei's browser", BAR_UA.huawei, STORES.appGallery, 10],
  ] as const) {
    await check(`the app bar on ${device}`, await phone(browser, site, userAgent, touchPoints), async (page) => {
      await page.goto(`${site}${LESSON}`);
      const href = await open(page).getAttribute("href");
      if (!(await bar(page).isVisible()) || href !== store) problems.push(`the app bar on ${device}: Open goes to ${href}, not ${store}`);
    });
  }

  // Safari on an iPhone: Apple's banner, at the page and its query, and no bar.
  await check("Safari's banner", await phone(browser, site, BAR_UA.iphoneSafari), async (page) => {
    await page.goto(`${site}${LESSON}?t=30`);
    const content = await page.locator('meta[name="apple-itunes-app"]').getAttribute("content");
    const want = `app-id=${APP_STORE_ID}, app-argument=${SITE}${LESSON}?t=30`;
    if (content !== want) problems.push(`Safari's banner: ${content}, not ${want}`);
    if ((await bar(page).isVisible()) || (await rootTop(page)) !== 0) problems.push("Safari on an iPhone: gets the app bar too");
  });

  // Computers, HarmonyOS NEXT and an installed web app: no bar, nor its icon.
  for (const [device, context] of [
    ["a computer", await browser.newContext(COMPUTER)],
    ["HarmonyOS NEXT", await phone(browser, site, BAR_UA.harmonyNext, 10)],
    ["an installed web app", await phone(browser, site, BAR_UA.android)],
  ] as const) {
    if (device === "an installed web app") {
      await context.addInitScript(() => {
        const real = window.matchMedia.bind(window);
        window.matchMedia = (q: string) => (q === "(display-mode: standalone)" ? ({ matches: true } as MediaQueryList) : real(q));
      });
    }
    await check(device, context, async (page) => {
      const icons: string[] = [];
      page.on("request", (r) => r.url().endsWith("/apple-touch-icon.png") && icons.push(r.url()));
      await page.goto(`${site}${LESSON}`);
      await page.waitForLoadState("networkidle");
      if ((await bar(page).isVisible()) || (await rootTop(page)) !== 0 || icons.length) problems.push(`${device}: gets the app bar`);
    });
  }

  // /app has neither: it sends a phone straight to its store.
  const html = await (await fetch(`${site}${APP_PATH}`)).text();
  if (html.includes('id="app-banner"') || html.includes("apple-itunes-app")) problems.push("/app: has the app bar or Safari's banner");
  return problems;
}
