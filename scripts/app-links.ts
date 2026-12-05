// The files that let the apps open islam200qa.ieasybooks.com's links (docs/web-deployment.md, App
// links), which Apple and Google fetch from the site without following a redirect:
//
// - Apple's, .well-known/apple-app-site-association, which scripts/web-build.ts writes from the
//   pages the apps have (apps/app/plugins/with-app-links.js) and serves as JSON, as it has no
//   extension;
// - Android's, .well-known/assetlinks.json, which the export copies from apps/app/public.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { appLinkPaths, appleAppSiteAssociation } from "../apps/app/plugins/with-app-links.js";

export const APPLE_APP_LINKS = ".well-known/apple-app-site-association";
export const ANDROID_APP_LINKS = ".well-known/assetlinks.json";

/** The iOS app, as Apple's file names it: its team, then its bundle ID (apps/app/app.json). */
export function appleAppID(root: string): string {
  const { ios } = JSON.parse(readFileSync(join(root, "apps/app/app.json"), "utf8")).expo;
  return `${ios.appleTeamId}.${ios.bundleIdentifier}`;
}

/** Apple's file, for the book in root (apps/app/src/content/book.json). */
export const appleAppLinks = (root: string) =>
  `${JSON.stringify(appleAppSiteAssociation(appleAppID(root), appLinkPaths(join(root, "apps/app/src/content/book.json"))), null, 2)}\n`;
