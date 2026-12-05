// islam200qa.ieasybooks.com's links open the apps at the same page: the plugin gives iOS the domain
// and Android a verified filter for the pages the apps have, the web build writes Apple's file for
// the same pages, and Android's file names the keys the stores' copies are signed with.
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import withAppLinks, { APP_LINK_HOST, appLinkPaths } from "../apps/app/plugins/with-app-links.js";
import { APP_PATH, SECTIONS, SITE } from "../apps/app/src/lib/site.ts";
import { ANDROID_APP_LINKS, appleAppID, appleAppLinks } from "./app-links.ts";
import { appAddresses, PAGES, ROOT } from "./hosting.ts";

const APP = join(ROOT, "apps/app");
const expo = JSON.parse(readFileSync(join(APP, "app.json"), "utf8")).expo;
const config = withAppLinks(expo);
const paths = appLinkPaths();

// Pages that stay on the web: the four the stores link, in Arabic and English.
const WEB_ONLY = ["/about", "/privacy", "/terms", "/support"].flatMap((p) => [p, `/en${p}`]);

/** The app's routes: (tabs) and index drop out, [id] stays. */
function routes(): string[] {
  const dir = join(APP, "src/app");
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".tsx") && !/(^|[/\\])[_+]/.test(f))
    .map((f) => {
      const parts = relative(dir, join(dir, f.replace(/\.tsx$/, "")))
        .split(sep)
        .filter((p) => !/^\(.*\)$/.test(p) && p !== "index");
      return `/${parts.join("/")}`;
    })
    .sort();
}

describe("the app links", () => {
  test("claim every page the apps have, and only those: every page of the site but the four the stores link", () => {
    expect([...paths].sort()).toEqual(appAddresses().filter((a) => !WEB_ONLY.includes(a)).sort());
    for (const page of WEB_ONLY) expect(appAddresses(), page).toContain(page);
    expect(paths.filter((p) => /^\/\d+$/.test(p))).toHaveLength(223);
    for (const path of ["/", "/intro", "/conclusion", "/chapters/1", "/chapters/7", APP_PATH]) expect(paths).toContain(path);
  });

  test("know every route of the app: a new one fails here until the site lists its page", () => {
    expect(routes()).toEqual([...PAGES, "/[id]", "/chapters/[id]"].sort());
    expect(paths.slice(0, 6)).toEqual([...Object.values(SECTIONS).map((s) => s.path), APP_PATH]);
  });

  test("give iOS the domain, and Android a verified filter for the same paths", () => {
    expect(APP_LINK_HOST).toBe(new URL(SITE).host);
    expect(config.ios.associatedDomains).toEqual([`applinks:${APP_LINK_HOST}`]);
    const [filter, ...others] = config.android.intentFilters;
    expect(others).toEqual([]);
    expect(filter).toMatchObject({ action: "VIEW", autoVerify: true, category: ["BROWSABLE", "DEFAULT"] });
    expect(filter.data[0]).toEqual({ scheme: "https", host: APP_LINK_HOST });
    expect(filter.data.slice(1)).toEqual(paths.map((path) => ({ path })));
  });

  test("name the iOS app in Apple's file, with the same paths", () => {
    expect(appleAppID(ROOT)).toBe(`${expo.ios.appleTeamId}.${expo.ios.bundleIdentifier}`);
    const [details, ...others] = JSON.parse(appleAppLinks(ROOT)).applinks.details;
    expect(others).toEqual([]);
    expect(details.appIDs).toEqual(["KJ597HLVMB.com.ieasybooks.islam200qa"]);
    expect(details.components).toEqual(paths.map((path) => ({ "/": path })));
  });

  test("verify Android's filter against the keys the stores' copies are signed with", () => {
    const assetlinks = JSON.parse(readFileSync(join(APP, "public", ANDROID_APP_LINKS), "utf8"));
    const [link] = assetlinks;
    expect(assetlinks).toHaveLength(1);
    expect(link.relation).toEqual(["delegate_permission/common.handle_all_urls"]);
    expect(link.target).toMatchObject({ namespace: "android_app", package_name: expo.android.package });
    // Google Play's app signing key, and the upload key the AppGallery APK is signed with, which
    // the release checks the builds against.
    const workflow = readFileSync(join(ROOT, ".github/workflows/release.yml"), "utf8");
    const upload = /SHA256: ([0-9A-F:]{95})/.exec(workflow)![1];
    expect(link.target.sha256_cert_fingerprints).toHaveLength(2);
    expect(link.target.sha256_cert_fingerprints).toContain(upload);
    for (const print of link.target.sha256_cert_fingerprints) expect(print).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
  });
});
