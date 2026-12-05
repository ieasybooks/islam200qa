// Draws the store images in apps/app/store/screenshots from the app itself: six scenes, at the
// sizes the App Store (iPhone, iPad), Google Play (phone, 7- and 10-inch tablets) and AppGallery
// take, plus the stores' icons and Google Play's feature graphic. Run it after a change to how
// the app looks, and commit what it writes; the release sends the images to the stores.
//
// It drives the app's web build in Chrome, at SITE (the dev server by default), with the lessons'
// posters from a media server that answers it: the media host only answers the website itself.
//
//   bun run media:serve &
//   EXPO_PUBLIC_MEDIA_URL=http://<LAN address>:8790 bun run dev &
//   bun scripts/store-screenshots.ts
//
// The icons need rsvg-convert (brew install librsvg).
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { night } from "../apps/app/src/lib/palette.ts";
import { image } from "./app-icons.ts";

const ROOT = join(import.meta.dir, "..");
const SITE = process.env.SITE ?? "http://localhost:8091";
const STATE_KEY = "islam200qa.v1";

// The screens each store shows, by the size it takes: an iPhone 6.9" (1320x2868), an iPad 13"
// (2064x2752), a 9:16 phone for Google Play and AppGallery (1080x1920), and Google Play's 7-inch
// (1200x1920) and 10-inch (2560x1600) tablets.
const DEVICES = {
  iphone: { viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  ipad: { viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2, isMobile: false, hasTouch: true },
  phone: { viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true },
  "seven-inch": { viewport: { width: 600, height: 960 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  "ten-inch": { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, isMobile: false, hasTouch: true },
} as const;
type Device = keyof typeof DEVICES;

const FOLDERS: Record<Device, string[]> = {
  iphone: ["app-store/ar/iphone"],
  ipad: ["app-store/ar/ipad"],
  phone: ["google-play/ar/phone", "appgallery/ar/phone"],
  "seven-inch": ["google-play/ar/seven-inch"],
  "ten-inch": ["google-play/ar/ten-inch"],
};

/** A reader part of the way through the book: the introduction and the first 13 questions done, in the 14th. */
const READER = {
  pos: { "14": 48 },
  done: Object.fromEntries(["intro", ...Array.from({ length: 13 }, (_, i) => String(i + 1))].map((id) => [id, true])),
  last: "14",
  saved: ["14", "3", "41", "112", "161"],
  autoplay: true,
  mode: "watch",
};

async function settle(page: Page, ms = 1200) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(ms);
}

/** The scenes, in the order the stores show them, night and day in turn. */
const SCENES: { name: string; night: boolean; mode?: "listen"; show: (page: Page) => Promise<void> }[] = [
  { name: "01-home", night: true, show: (page) => open(page, "/") },
  { name: "02-lesson", night: true, show: (page) => open(page, "/14") },
  { name: "03-listen", night: false, mode: "listen", show: (page) => open(page, "/14") },
  { name: "04-chapter", night: false, show: (page) => open(page, "/chapters/2") },
  {
    name: "05-search",
    night: true,
    show: async (page) => {
      await open(page, "/search");
      await page.getByPlaceholder("ابحث في الأسئلة والأجوبة").fill("الإحسان");
      await settle(page, 900);
    },
  },
  { name: "06-saved", night: false, show: (page) => open(page, "/saved") },
];

async function open(page: Page, path: string) {
  await page.goto(SITE + path);
  await settle(page);
}

async function screenshots(browser: Browser, out: string) {
  for (const [device, options] of Object.entries(DEVICES) as [Device, (typeof DEVICES)[Device]][]) {
    for (const scene of SCENES) {
      const context = await browser.newContext({ ...options, colorScheme: scene.night ? "dark" : "light", locale: "ar" });
      await context.addInitScript(
        ([key, value]) => localStorage.setItem(key, value),
        [STATE_KEY, JSON.stringify({ ...READER, mode: scene.mode ?? READER.mode })] as const,
      );
      const page = await context.newPage();
      await scene.show(page);
      const shot = await page.screenshot();
      // AppGallery takes at most five screenshots (ieasybooks-release store check): the first five.
      const folders = FOLDERS[device].filter((f) => !f.startsWith("appgallery") || SCENES.indexOf(scene) < 5);
      for (const folder of folders) {
        mkdirSync(join(out, folder), { recursive: true });
        writeFileSync(join(out, folder, `${scene.name}.png`), shot);
      }
      await context.close();
      console.log(`  ${device} ${scene.name}`);
    }
  }
}

/** Google Play's 1024x500 banner: the mark in lamplight, the name and the book. */
async function featureGraphic(browser: Browser, file: string) {
  const fonts = createRequire(join(ROOT, "apps/app/package.json"));
  const font = (name: string, path: string) =>
    `@font-face { font-family: ${name}; src: url(data:font/ttf;base64,${readFileSync(fonts.resolve(path)).toString("base64")}); }`;
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><style>
    ${font("Ui", "@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold/IBMPlexSansArabic_600SemiBold.ttf")}
    ${font("Text", "@expo-google-fonts/noto-naskh-arabic/400Regular/NotoNaskhArabic_400Regular.ttf")}
    html, body { margin: 0; width: 1024px; height: 500px; background: ${night.bg}; }
    body { display: flex; align-items: center; justify-content: center; gap: 4px; }
    .mark { width: 216px; height: 216px; }
    .name { font: 600 64px/1.3 Ui; color: ${night.ink}; margin: 0; }
    .book { font: 400 34px/1.5 Text; color: ${night.acc}; margin: 10px 0 0; }
  </style></head><body>
    <div class="mark">${image(216, 1, night.acc)}</div>
    <div><p class="name">الإسلام في ٢٠٠ سؤال وجواب</p><p class="book">أعلام السنة المنشورة، بشرح مرئي ومسموع</p></div>
  </body></html>`;
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file });
  await page.close();
}

/** The icons the stores show on their listings: the app's icon at 512 and 216 pixels. */
function storeIcons(out: string) {
  const work = mkdtempSync(join(tmpdir(), "store-icons-"));
  try {
    for (const [store, side] of [
      ["google-play", 512],
      ["appgallery", 216],
    ] as const) {
      const svg = join(work, `${store}.svg`);
      writeFileSync(svg, image(side, 0.63, night.acc, night.bg));
      mkdirSync(join(out, store, "ar"), { recursive: true });
      execFileSync("rsvg-convert", ["--format=png", "--output", join(out, store, "ar", "icon.png"), svg]);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const out = join(ROOT, "apps/app/store/screenshots");
  if (!(await fetch(SITE).then((r) => r.ok, () => false))) throw new Error(`${SITE} didn't answer: start the app first (see the top of this file)`);
  rmSync(out, { recursive: true, force: true });
  storeIcons(out);
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    await featureGraphic(browser, join(out, "google-play/ar/feature-graphic.png"));
    await screenshots(browser, out);
  } finally {
    await browser.close();
  }
  console.log(`store images in ${out}`);
}
