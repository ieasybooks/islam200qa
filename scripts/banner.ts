// The app's banner: the mark in lamplight on night, beside the app's name and the book's. Google
// Play shows it as the feature graphic (scripts/store-screenshots.ts) and the website as the
// preview of a shared link (scripts/og-card.ts). It's laid out for Google Play's 1024x500 and
// scaled to fit other sizes.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import type { Browser } from "playwright";
import { night } from "../apps/app/src/lib/palette.ts";
import { image } from "./app-icons.ts";

const ROOT = join(import.meta.dir, "..");

/** The banner's words. */
export const BANNER = { name: "الإسلام في ٢٠٠ سؤال وجواب", book: "أعلام السنة المنشورة، بشرح مرئي ومسموع" };

/** The banner as a page of `width` by `height` pixels, with the app's fonts inlined. */
export function bannerHtml(width: number, height: number) {
  const scale = Math.min(width / 1024, height / 500);
  const px = (n: number) => Math.round(n * scale);
  const fonts = createRequire(join(ROOT, "apps/app/package.json"));
  const font = (name: string, path: string) =>
    `@font-face { font-family: ${name}; src: url(data:font/ttf;base64,${readFileSync(fonts.resolve(path)).toString("base64")}); }`;
  return `<!doctype html><html lang="ar" dir="rtl"><head><style>
    ${font("Ui", "@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold/IBMPlexSansArabic_600SemiBold.ttf")}
    ${font("Text", "@expo-google-fonts/noto-naskh-arabic/400Regular/NotoNaskhArabic_400Regular.ttf")}
    html, body { margin: 0; width: ${width}px; height: ${height}px; background: ${night.bg}; }
    body { display: flex; align-items: center; justify-content: center; gap: ${px(4)}px; }
    .mark { width: ${px(216)}px; height: ${px(216)}px; }
    .name { font: 600 ${px(64)}px/1.3 Ui; color: ${night.ink}; margin: 0; }
    .book { font: 400 ${px(34)}px/1.5 Text; color: ${night.acc}; margin: ${px(10)}px 0 0; }
  </style></head><body>
    <div class="mark">${image(px(216), 1, night.acc)}</div>
    <div><p class="name">${BANNER.name}</p><p class="book">${BANNER.book}</p></div>
  </body></html>`;
}

/** Draws the banner at `width` by `height` into the PNG `file`. */
export async function drawBanner(browser: Browser, width: number, height: number, file: string) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  try {
    await page.setContent(bannerHtml(width, height));
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: file });
  } finally {
    await page.close();
  }
}
