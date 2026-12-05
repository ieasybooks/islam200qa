import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { OG_CARD } from "../apps/app/src/lib/site.ts";
import { OG_CARD_FILE } from "./og-card.ts";

test("the link preview is drawn, opaque, at the size the pages give for it", () => {
  const bytes = readFileSync(OG_CARD_FILE);
  expect(bytes.subarray(1, 4).toString("latin1")).toBe("PNG");
  const colorType = bytes[25];
  expect({ width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), alpha: colorType === 4 || colorType === 6 }).toEqual({ width: OG_CARD.width, height: OG_CARD.height, alpha: false });
});
