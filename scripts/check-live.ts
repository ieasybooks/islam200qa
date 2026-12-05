// Checks that islam200qa.ieasybooks.com serves the export in apps/app/dist. The web workflow runs
// it after each deploy, and for a commit that's already live; run it after deploying by hand too.
//
//   bun scripts/check-live.ts [https://islam200qa.ieasybooks.com]
//
// - The home page loads this build's scripts, whose names carry their content's hash. A deploy
//   takes a few seconds to reach every location, so while it loads another build's, it asks
//   again every 10 seconds, for up to two minutes.
// - Then everything scripts/hosting.ts expects: every page at its address and every file byte
//   for byte, with its type and caching, and the not-found page for addresses that aren't files.
//   While anything is off, it asks again every 10 seconds, for up to two minutes.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildFiles, DIST, hostingProblems, ROOT, SITE } from "./hosting.ts";

export class LiveError extends Error {}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** The build's scripts, as a page loads them. */
export function scripts(html: string): string[] {
  return [...new Set([...html.matchAll(/(?:src|href)="(\/_expo\/static\/[^"]+)"/g)].map((m) => m[1]!))].sort();
}

/** Waits until the home page loads the build's scripts. */
export async function waitForBuild(site: string, dist = DIST, fetchFn: Fetch = fetch, sleep = wait, attempts = 12): Promise<void> {
  const expected = scripts(readFileSync(join(dist, "index.html"), "utf8"));
  if (!expected.length) throw new LiveError(`${join(dist, "index.html")} loads no scripts from /_expo/static; build the export first`);
  let served = "";
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetchFn(`${site}/?release-check=${Date.now()}`, { redirect: "manual", signal: AbortSignal.timeout(30_000) });
      const found = response.ok ? scripts(await response.text()) : [];
      if (found.join() === expected.join()) return;
      served = response.ok ? `a page loading ${found.join(", ") || "no scripts"}` : `HTTP ${response.status}`;
    } catch (error) {
      served = (error as Error).message;
    }
    if (attempt === attempts) {
      throw new LiveError(`${site} still serves another build after ${attempts} tries: / is ${served}, not one loading ${expected.join(", ")}.`);
    }
    await sleep(10_000);
  }
}

/**
 * Waits for the build, then checks the rest until it's right; throws what's still wrong after the
 * last try. Returns the number of files checked.
 */
export async function checkLive(site: string, dist = DIST, fetchFn: Fetch = fetch, sleep = wait, attempts = 12, root = ROOT): Promise<number> {
  await waitForBuild(site, dist, fetchFn, sleep, attempts);
  for (let attempt = 1; ; attempt++) {
    const problems = await hostingProblems(site, dist, fetchFn, root);
    if (!problems.length) return buildFiles(dist).length;
    if (attempt === attempts) {
      throw new LiveError(`${site} serves this build's scripts, but after ${attempts} tries:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    }
    await sleep(10_000);
  }
}

if (import.meta.main) {
  const site = (process.argv[2] ?? SITE).replace(/\/+$/, "");
  try {
    const files = await checkLive(site);
    console.log(`${site} serves this build: its ${files} files, every page at its address, and the not-found page for addresses that aren't files.`);
  } catch (error) {
    if (!(error instanceof LiveError)) throw error;
    console.error(error.message);
    process.exit(1);
  }
}
