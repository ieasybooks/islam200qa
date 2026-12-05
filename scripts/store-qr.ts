// Draws the QR code /app shows on wide windows, for a reader at a computer to scan with their
// phone: it leads to /app, which sends the phone on to its store. Dark modules on the day paper,
// inside the quiet zone scanners need, so it reads the same in the night theme. Run it after
// changing the page's address or the day palette, and commit what it writes.
//
//   bun scripts/store-qr.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import qrcode from "qrcode-generator";
import { day } from "../apps/app/src/lib/palette.ts";
import { APP_PATH, SITE } from "../apps/app/src/lib/site.ts";

/** The modules of paper around a code that the standard asks for. */
const QUIET = 4;

/** The address the code holds, and where it's drawn. */
export const ADDRESS = `${SITE}${APP_PATH}`;
export const FILE = join(import.meta.dir, "../apps/app/assets/stores/qr.svg");

/** A QR code of `text` as an SVG, one unit a module, its dark modules drawn as runs along each row. */
export function drawQr(text: string): string {
  const qr = qrcode(0, "M");
  qr.addData(text, "Byte");
  qr.make();
  const n = qr.getModuleCount();
  const side = n + 2 * QUIET;
  const runs: string[] = [];
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; ) {
      if (!qr.isDark(row, col)) {
        col++;
        continue;
      }
      let end = col;
      while (end < n && qr.isDark(row, end)) end++;
      runs.push(`M${col + QUIET} ${row + QUIET}h${end - col}v1h${col - end}z`);
      col = end;
    }
  }
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges">`,
    `<rect width="${side}" height="${side}" fill="${day.bg}"/>`,
    `<path fill="${day.ink}" d="${runs.join("")}"/>`,
    `</svg>`,
    ``,
  ].join("\n");
}

if (import.meta.main) {
  mkdirSync(dirname(FILE), { recursive: true });
  writeFileSync(FILE, drawQr(ADDRESS));
  console.log(`${ADDRESS} in ${FILE}`);
}
