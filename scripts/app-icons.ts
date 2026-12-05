// Draws the apps' icons and splash images in apps/app/assets/app, and the website's icons in
// apps/app/public, from the brand mark (apps/app/src/components/icons.ts) in the palettes' colours
// (apps/app/src/lib/palette.ts): the mark in lamplight on night, as design/islam200qa-app.html
// shows it. Run it after changing the mark or its colours, and commit what it writes. It needs
// rsvg-convert (brew install librsvg).
//
//   bun scripts/app-icons.ts
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MARK } from "../apps/app/src/components/icons.ts";
import { day, night } from "../apps/app/src/lib/palette.ts";

const APP = join(import.meta.dir, "../apps/app");

/** The mark's stroke, as the app draws it (components/svg.tsx). */
const STROKE = 47;

/** The mark `height` pixels tall, centred in a square of `side`. */
function mark(color: string, side: number, height: number) {
  const width = MARK.width(height);
  const fills = MARK.fills.map((d) => `<path d="${d}" fill="${color}"/>`).join("");
  return `<svg x="${(side - width) / 2}" y="${(side - height) / 2}" width="${width}" height="${height}" viewBox="${MARK.viewBox}">${fills}<path d="${MARK.stroke}" fill="none" stroke="${color}" stroke-width="${STROKE}" stroke-miterlimit="10"/></svg>`;
}

/**
 * A square image of `side` pixels with the mark at `share` of its height, on `paper` (with corners
 * rounded to `radius` of the side) or on nothing.
 */
export function image(side: number, share: number, color: string, paper?: string, radius = 0) {
  const ground = paper ? `<rect width="${side}" height="${side}" rx="${side * radius}" fill="${paper}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="0 0 ${side} ${side}">${ground}${mark(color, side, side * share)}</svg>`;
}

// In the design the mark stands 63% of the icon's height. An Android adaptive icon shows the middle
// two thirds of its foreground, so the same mark there is 42% of it; its farthest points stay well
// inside the circle every launcher keeps.
const ICON = 0.63;
const ADAPTIVE = ICON * (72 / 108);
const LAMP = night.acc;

export const ICONS: Record<string, string> = {
  // iOS: the icon, the one the system shows on its own dark background, and the grey one it tints.
  "icon.png": image(1024, ICON, LAMP, night.bg),
  "icon-dark.png": image(1024, ICON, LAMP),
  "icon-tinted.png": image(1024, ICON, "#FFFFFF"),
  // Android: the adaptive icon's foreground over night.bg, and the shape its themed icon tints.
  "adaptive-foreground.png": image(1024, ADAPTIVE, LAMP),
  "adaptive-monochrome.png": image(1024, ADAPTIVE, "#FFFFFF"),
  // The splash screen's mark on the page colour: walnut by day, lamplight by night.
  "splash.png": image(512, 1, day.acc),
  "splash-dark.png": image(512, 1, LAMP),
};

/** How tall the splash screen's mark stands, in points, as in the design. */
export const SPLASH_WIDTH = 64;

// The website's: the icon's tile, rounded as the browser won't round it, and the one iOS puts on
// its home screen, which it rounds itself.
export const PUBLIC: Record<string, string> = {
  "favicon.svg": image(32, 0.625, LAMP, night.bg, 0.225),
  "apple-touch-icon.png": image(180, ICON, LAMP, night.bg),
};

/** An .ico holding one PNG, which every browser that still asks for /favicon.ico reads. */
export function ico(png: Buffer, side: number) {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2); // an icon
  head.writeUInt16LE(1, 4); // one image
  head.writeUInt8(side % 256, 6);
  head.writeUInt8(side % 256, 7);
  head.writeUInt16LE(1, 10); // colour planes
  head.writeUInt16LE(32, 12); // bits per pixel
  head.writeUInt32LE(png.length, 14);
  head.writeUInt32LE(22, 18); // where the PNG starts
  return Buffer.concat([head, png]);
}

if (import.meta.main) {
  const work = mkdtempSync(join(tmpdir(), "app-icons-"));
  const png = (svg: string, out: string) => {
    const source = join(work, "image.svg");
    writeFileSync(source, svg);
    execFileSync("rsvg-convert", ["--format=png", "--output", out, source]);
  };
  try {
    for (const [dir, images] of [
      ["assets/app", ICONS],
      ["public", PUBLIC],
    ] as const) {
      const out = join(APP, dir);
      mkdirSync(out, { recursive: true });
      for (const [name, svg] of Object.entries(images)) {
        if (name.endsWith(".svg")) writeFileSync(join(out, name), svg + "\n");
        else png(svg, join(out, name));
      }
      console.log(`${Object.keys(images).join(", ")} in ${out}`);
    }
    png(PUBLIC["favicon.svg"]!, join(work, "favicon.png"));
    writeFileSync(join(APP, "public/favicon.ico"), ico(readFileSync(join(work, "favicon.png")), 32));
    console.log(`favicon.ico in ${join(APP, "public")}`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
