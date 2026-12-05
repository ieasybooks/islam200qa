// Draws the website's link preview, apps/app/public/og-card.png: the app's banner (scripts/banner.ts)
// at the 1200x630 that link previews show large. Every page but a lesson's names it as its Open
// Graph image (apps/app/src/lib/meta.ts); a lesson's preview is its poster. Run it after changing
// the banner, and commit what it writes.
//
//   bun scripts/og-card.ts
import { join } from "node:path";
import { chromium } from "playwright";
import { OG_CARD } from "../apps/app/src/lib/site.ts";
import { drawBanner } from "./banner.ts";

export const OG_CARD_FILE = join(import.meta.dir, "../apps/app/public", OG_CARD.path);

if (import.meta.main) {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    await drawBanner(browser, OG_CARD.width, OG_CARD.height, OG_CARD_FILE);
  } finally {
    await browser.close();
  }
  console.log(`link preview in ${OG_CARD_FILE}`);
}
