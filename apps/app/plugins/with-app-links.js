// islam200qa.ieasybooks.com's links open the apps at the same page, as iOS
// universal links and Android's verified App Links (docs/web-deployment.md,
// App links). This plugin gives iOS the domain and Android a verified filter;
// scripts/web-build.ts writes Apple's file from the same paths, and Android's
// is public/.well-known/assetlinks.json.
//
// Both take the pages the apps have, each by its exact path, since a lesson's
// page sits at the site's root beside pages that stay on the web: the app's
// sections (src/lib/site.ts's SECTIONS), /app (which goes home in the apps),
// every chapter and every lesson. About, privacy, terms and support stay on the
// web, as the stores link them. scripts/app-links.test.ts keeps the paths in
// step with the site's pages.
//
// Plain JavaScript, as Expo reads the app's config with Node: the chapters and
// lessons come from the book, so build it first (bun run content:build).
const { existsSync, readFileSync } = require("node:fs");
const { join } = require("node:path");

const APP_LINK_HOST = "islam200qa.ieasybooks.com";
const PAGES = ["/", "/search", "/saved", "/downloads", "/settings", "/app"];
const BOOK = join(__dirname, "../src/content/book.json");

/** Every path the apps open, from the book. */
function appLinkPaths(bookFile = BOOK) {
  if (!existsSync(bookFile)) throw new Error(`with-app-links: no ${bookFile}; build the book first (bun run content:build)`);
  const book = JSON.parse(readFileSync(bookFile, "utf8"));
  return [...PAGES, ...book.chapters.map((c) => `/chapters/${c.id}`), ...book.lessons.map((l) => `/${l.id}`)];
}

/** Apple's apple-app-site-association for the iOS app `appID` (team.bundle). */
const appleAppSiteAssociation = (appID, paths = appLinkPaths()) => ({
  applinks: { details: [{ appIDs: [appID], components: paths.map((path) => ({ "/": path })) }] },
});

const withAppLinks = (config) => ({
  ...config,
  ios: { ...config.ios, associatedDomains: [`applinks:${APP_LINK_HOST}`] },
  android: {
    ...config.android,
    intentFilters: [
      {
        action: "VIEW",
        autoVerify: true,
        data: [{ scheme: "https", host: APP_LINK_HOST }, ...appLinkPaths().map((path) => ({ path }))],
        category: ["BROWSABLE", "DEFAULT"],
      },
    ],
  },
});

module.exports = withAppLinks;
module.exports.APP_LINK_HOST = APP_LINK_HOST;
module.exports.appLinkPaths = appLinkPaths;
module.exports.appleAppSiteAssociation = appleAppSiteAssociation;
