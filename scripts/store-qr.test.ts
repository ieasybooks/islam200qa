import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ADDRESS, drawQr, FILE } from "./store-qr.ts";

test("/app's QR code is the one the script draws now, for the page's address", () => {
  expect(ADDRESS).toBe("https://islam200qa.ieasybooks.com/app");
  expect(readFileSync(FILE, "utf8"), "run bun scripts/store-qr.ts").toBe(drawQr(ADDRESS));
});
