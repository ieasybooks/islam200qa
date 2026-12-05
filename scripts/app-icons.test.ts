import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { day, night } from "../apps/app/src/lib/palette.ts";
import { ICONS, PUBLIC, SPLASH_WIDTH } from "./app-icons.ts";

const APP = join(import.meta.dir, "../apps/app");

// A PNG's size and whether it has an alpha channel, from its header.
function png(path: string) {
  const bytes = readFileSync(join(APP, path));
  const colorType = bytes[25]!;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), alpha: colorType === 4 || colorType === 6 };
}

describe("the apps' icons", () => {
  test("are all drawn, at the sizes the stores take", () => {
    for (const name of Object.keys(ICONS)) {
      const side = name.startsWith("splash") ? 512 : 1024;
      expect(png(`assets/app/${name}`), name).toMatchObject({ width: side, height: side });
    }
  });

  test("give iOS an opaque icon, since App Store Connect refuses one with transparency", () => {
    expect(png("assets/app/icon.png").alpha).toBe(false);
  });

  test("draw the others over the system's own background", () => {
    for (const name of Object.keys(ICONS).filter((n) => n !== "icon.png")) expect(png(`assets/app/${name}`).alpha, name).toBe(true);
  });
});

describe("the website's icons", () => {
  test("are drawn, the one iOS rounds opaque", () => {
    for (const name of Object.keys(PUBLIC).filter((n) => n.endsWith(".png"))) expect(png(`public/${name}`), name).toEqual({ width: 180, height: 180, alpha: false });
    expect(readFileSync(join(APP, "public/favicon.svg"), "utf8")).toStartWith("<svg");
  });

  test("include a /favicon.ico holding a 32-pixel PNG", () => {
    const bytes = readFileSync(join(APP, "public/favicon.ico"));
    expect([bytes.readUInt16LE(2), bytes.readUInt16LE(4), bytes[6]]).toEqual([1, 1, 32]);
    expect(bytes.subarray(22, 26).toString("latin1")).toBe("\x89PNG");
  });
});

describe("app.json", () => {
  const expo = JSON.parse(readFileSync(join(APP, "app.json"), "utf8")).expo;
  const splash = expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === "expo-splash-screen")[1];

  test("sets the icons and the splash screen on the palettes' backgrounds", () => {
    expect(expo.android.adaptiveIcon.backgroundColor).toBe(night.bg);
    expect(splash.backgroundColor).toBe(day.bg);
    expect(splash.dark.backgroundColor).toBe(night.bg);
    expect(splash.imageWidth).toBe(SPLASH_WIDTH);
  });
});
