# Web deployment

islam200qa.ieasybooks.com is the app's web export (Expo Router's static rendering of `apps/app`), served by the static assets of the `islam200qa-web` Worker (`wrangler.jsonc`), which has no script. [ieasybooks/infrastructure](https://github.com/ieasybooks/infrastructure) owns the `ieasybooks.com` zone, the Worker's custom domain, its deploy token and the vault's rules ("Islam in 200 Q&A website" in its README), and the media host, islam200qa-media.ieasybooks.com ("Islam in 200 Q&A media"); this repository owns the Worker's assets, its Wrangler settings and its deploys. Until version 2.0.0 the site was the Flutter app's web build, and Netlify hosted it before that.

## The build

`bun run web:build` (`scripts/web-build.ts`) writes the book (`scripts/build-content.ts`, into `apps/app/src/content/book.json`, which isn't committed), exports the app for the web into `apps/app/dist` (`expo export --platform web --clear`), finishes the export for Workers, and checks it.

- **Every page is a file.** Each lesson (`/intro`, `/1` to `/223`, `/conclusion`), each chapter (`/chapters/1`…), the tabs, search, `/app`, and the site's pages in Arabic and English (`/about`, `/privacy`, `/terms`, `/support`, `/en/…`) are rendered ahead of time, so they show before any script runs and search engines read them. A page that would be `x/index.html` moves to `x.html`: Workers serves `/x` from `x.html`, but redirects `/x` to `/x/` for `x/index.html`. The check fails if a lesson or chapter of the book has no page.
- **404.html** is the app's not-found page (`+not-found.html`), which Workers serves with a 404 for any address that isn't a file.
- **Search engines.** `sitemap.xml` (`scripts/sitemap.ts`) lists every page they may list: home, every chapter and lesson, and the site's own pages, each paired with its English twin (`/about` and `/en/about`). `robots.txt` (`apps/app/public`) names it. The others, `/app`, search, saved lessons, downloads and settings, are out of the sitemap and ask search engines to leave them out (`noindex`); the check fails if a page and the sitemap disagree. The `ieasybooks.com` zone puts Cloudflare's own robots.txt, its content signals, ahead of the site's.
- **App links.** `.well-known/apple-app-site-association`, Apple's file for the pages the apps open, written from the book (see [App links](#app-links)), and `.well-known/assetlinks.json`, Android's, which the export copies from `apps/app/public`. The check fails if either isn't the app's.
- **The app bar.** Phones' browsers are offered the app (`app/+html.tsx`, `appBanner` in `apps/app/src/lib/stores.ts`). Safari on iPhones and iPads gets Apple's own banner (`apple-itunes-app`), which opens the app at the page or offers it from the App Store. Other phones' browsers get a bar above the page, drawn before the app's scripts run, with the page moved down to make room, in the phone's theme: Android browsers open the app at the same page through its `islam200qa://` address (Google Play without it), apps' browsers on Android and other iOS browsers get the store page, and Huawei phones AppGallery's. Computers, HarmonyOS NEXT, installed web apps and `/app` get no bar. Open pauses the lesson playing on the page and its next one; × hides the bar for the visit.
- **Media.** The lessons' videos, recordings and posters come from `https://islam200qa-media.ieasybooks.com`. The build sets `EXPO_PUBLIC_MEDIA_URL` to it, whatever a `.env` or the shell says (a LAN media server's address for development, say), and the check fails if a script doesn't name it, or if a page or script names an address on this machine or a private network.
- **Plain addresses.** Cloudflare answers an address with characters it would percent-encode (`@`, `+`, `[`) with a redirect to the encoded form: a round trip before each font and script. So the export names its assets by plain addresses (`ISLAM200QA_WEB_EXPORT=1` adds `apps/app/plugins/plain-asset-paths.js` to Metro, which makes Expo's `@expo-google-fonts+amiri-quran@0.4.1` folders `_expo-google-fonts_amiri-quran_0.4.1`), and the finishing step renames any script named so, such as a route's own script, `[id]-<hash>.js`, were routes split off again (see One script), to `_id_-<hash>.js`. A script naming it changes, so it takes a new name with its new content's hash, and the pages name the new names. Expo also exports an image's other scales (`close-icon@2x.png`), which no page names; they stay as they are.
- **One script.** On the web Expo splits each route's code into a script of its own unless `asyncRoutes` is off (`apps/app/app.json`), and Expo Router draws nothing in place of a page whose script hasn't arrived: a move to a chapter or a lesson showed an empty screen while it downloaded. With it off, every route is in the app's script, so a move draws the next page in the next frames, with nothing to fetch.
- **`/app`**, the one address to share for the apps (`apps/app/src/lib/stores.ts`). A script in its head sends iPhones and iPads to the App Store, Huawei's browser and web views on Huawei phones to AppGallery, and other Android phones to Google Play, in place of the page, before the app's scripts run. Computers, and HarmonyOS NEXT, which runs no Android apps, get the page: the stores' own Arabic badges, and on wide windows a QR code of the page (`scripts/store-qr.ts` draws it). Search engines leave it out (`noindex`); in the apps it opens the book.
- **Link previews.** Each page names its Open Graph image with its size and a description of it, for a large preview: a lesson's poster, and the app's banner for every other page, `apps/app/public/og-card.png` at 1200x630, which `scripts/og-card.ts` draws as Google Play's feature graphic is drawn (`scripts/banner.ts`).
- **Font preloads.** Expo preloads every font the app loads on every page, about a megabyte. Each page keeps the preloads of the faces its markup draws with: the interface's IBM Plex Sans Arabic everywhere, Noto Naskh on a lesson's answer, Amiri Quran where it quotes a verse. The others load when the app asks for them.
- **`_headers`**, written by the build (see Serving).
- **The Flutter app's service worker.** The Flutter site registered `flutter_service_worker.js`, which kept its files offline in browsers that visited it. `apps/app/public/flutter_service_worker.js`, which the export copies, takes its place when such a browser checks for an update: it deletes the caches, unregisters itself and reloads the site's open pages, which then come from the network like any other visit. It handles no requests. Keep it: a browser that hasn't been back since still has the old one.

The check also fails if Cloudflare would serve the export otherwise than the hosting tests expect: a `_redirects` file (Cloudflare applies its rules before serving any file), an immutable rule that isn't one file, more than 100 rules, or a file over Cloudflare's 25 MiB. `bun scripts/web-build.ts --no-build` runs the checks alone on `apps/app/dist` as it is.

## Serving

`wrangler.jsonc`:

- `html_handling: "auto-trailing-slash"`: `/12` answers with `12.html`, and `/12.html` and `/12/` redirect to `/12`.
- `not_found_handling: "404-page"`: an address that isn't a file answers with `404.html` and a 404, a missing script or font included. The site no longer answers every address with its home page as Netlify's `/* /index.html 200` and the Flutter site did.
- `workers_dev` and `preview_urls` are off, and there are no `routes`: Terraform owns the custom domain. Don't add routes here, or a Worker script resource to Terraform: each has one owner.

`_headers`, which the build writes into the export:

- Files whose names carry their content's hash (`_expo/static`, `assets`) are cached for a year as immutable, each by its own rule: a rule with `*` would also mark the 404 page served for a missing one immutable. Since such a file is cached under its name for a year, finishing the export may never change one's bytes; the build fails if a step did.
- Apple's app-links file, which has no extension, is served as JSON.
- Everything else (the pages, the icons, the sitemap, the app-links files, `flutter_service_worker.js`) keeps Workers' `public, max-age=0, must-revalidate`, so a deploy shows at once.
- Every answer gets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` and `Referrer-Policy: strict-origin-when-cross-origin`.

The `ieasybooks.com` zone adds Cloudflare Web Analytics' beacon to the pages (`auto_install`), which the privacy policy describes as aggregate statistics without cookies. Don't add `Cache-Control: no-transform`, which would stop it.

## App links

Links to islam200qa.ieasybooks.com open the apps at the same page, as iOS universal links and Android's verified App Links. Expo Router routes an incoming `https://islam200qa.ieasybooks.com/…` link by its path, and the apps have the same routes as the site, so a lesson's link opens that lesson.

- `apps/app/plugins/with-app-links.js` gives iOS the associated domain `applinks:islam200qa.ieasybooks.com` and Android a verified filter (`autoVerify`) for the pages the apps have, each by its exact path, as a lesson's page sits at the site's root beside pages that stay on the web: home, search, saved lessons, downloads, settings, `/app` (whose route in the apps goes home), every chapter and every lesson, from the book. About, privacy, terms and support stay on the web, as the stores link them. `scripts/app-links.test.ts` keeps the paths in step with the app's routes and the site's pages: a new route fails it until the site lists its page.
- The web build writes Apple's file, `.well-known/apple-app-site-association`, from the same paths (`scripts/app-links.ts`), and serves it as JSON. Android's, `apps/app/public/.well-known/assetlinks.json`, names two keys: Google Play's app signing key (`3A:78:29…`, in Play Console under App integrity, or the Play API's `generatedApks`), which signs what Play installs, and the upload key (`9D:E6:FD…`), which signs the APK AppGallery serves. Apple and Google fetch both from the site without following redirects; the hosting checks and `check-live.ts` check that they answer that way.
- The App ID `com.ieasybooks.islam200qa` has the Associated Domains capability, turned on on 5 December 2026 through the App Store Connect API. Turning it on invalidated the App Store provisioning profile, which was made again with the same name and certificate.

Apple's CDN fetches the file again within a day or so of a change: `curl https://app-site-association.cdn-apple.com/a/v1/islam200qa.ieasybooks.com` shows what devices get. Google's view is at `https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://islam200qa.ieasybooks.com&relation=delegate_permission/common.handle_all_urls`. Links open the apps from other apps, such as Messages, WhatsApp or a search result, not from a page of the site or an address typed into the browser, and only in an app version with the links (2.1.0 on).

## Checks

`.github/workflows/check.yml`'s Web job runs on pull requests, and on each commit pushed to main before it deploys:

1. `bun run content:build`, then `bun run check`: the typecheck and the unit tests, the scripts' (`scripts/*.test.ts`) among them.
2. `bun run web:build`, with its checks.
3. `bun run web:test` (`scripts/test-hosting.ts`), against the export as Cloudflare serves it: `wrangler dev` on a free loopback port, without Cloudflare credentials.
   - Every page answers at its address without a redirect, and every other file byte for byte at its path, with its type and caching and the headers every answer gets, the sitemap and the app-links files among them; a shared question link answers with its page; addresses that aren't files (a missing page, question, chapter, script and font, `_headers`, and the Flutter app's `main.dart.js` and `manifest.json`) answer with the not-found page and a 404, never cached (`scripts/hosting.ts`).
   - Headless Chromium opens `/`, `/privacy` and `/12`, each in a fresh profile. No script fails, every request to the site succeeds, the interface's font loads from the site, and the only other host asked is the media host, for a lesson's poster; requests to it are blocked. `bun run web:test --online` lets them through.
   - Past starting up (`scripts/page-checks.ts`): a move from home to a chapter and on to a lesson fetches no script and never shows an empty screen; the search field runs right to left, its placeholder too; `/app` sends an iPhone, an iPad, an Android phone and a Huawei phone to their stores, in place of the page, and shows a computer the three badges and a QR code that reads the page's address; `/`, a chapter, `/about`, `/app` and a lesson name their preview images, and the site serves the banner; and the app bar: on Android it's drawn above the page before the app's scripts run and stays there once they do, Open goes to the app at the page the reader is on and pauses the player, × hides it for the visit, and it follows the night theme; other phones' Open goes to their store; Safari on an iPhone gets Apple's banner at the page and no bar; computers, HarmonyOS NEXT, an installed web app and `/app` get neither.
   - A visitor of the Flutter app comes back: a page a stand-in for its service worker controls, with its cache, gets the site's `flutter_service_worker.js` as an update, which deletes the cache, unregisters itself and reloads the page.
4. `bun run web:deploy:check`: Wrangler's dry run of the deploy.

The browser is the Chromium headless shell of the Playwright in `bun.lock`: install it once with `./node_modules/.bin/playwright install --only-shell chromium`. `bun run web:preview` serves the export at `http://127.0.0.1:8787` to look at.

## Deploys

Each commit pushed to main deploys once its checks pass. `.github/workflows/release-please.yml` runs `check.yml` on the pushed commit, marks it with a **Checks** status saying how they ended, and once they passed calls `.github/workflows/web.yml`, which:

1. builds the commit (`bun run web:build`): the book, the export, and its checks;
2. gets `ISLAM200QA_WEB_DEPLOY_TOKEN` from the vault, a token that can deploy the `islam200qa-web` Worker and nothing else;
3. compares the commit with the one live (`scripts/deploy-order.ts`);
4. deploys it with `wrangler deploy --message <commit> --tag <its first 12 digits>`;
5. checks islam200qa.ieasybooks.com serves it (`scripts/check-live.ts`).

The site only moves forward along main. Each deploy records its full commit SHA as its Worker version's message, and `deploy-order.ts` reads the commit of the version serving all of the site's traffic, then asks GitHub how the new commit compares:

| The commit, against the live one | What happens |
| --- | --- |
| Newer | It deploys. |
| The same | Nothing uploads; the site is checked again, which is what re-running a deploy whose live check failed does. |
| Older | It's skipped: a newer commit is live. |
| Diverged, or the live version records no commit, or traffic is split between versions | The run fails; sort the site out by hand first. |

Deploys wait for each other in one queue (`queue: max`, up to 100) from reading the live commit to checking the site, so none can go live in between. GitHub starts queued runs roughly in order but doesn't promise it, so a commit that waited behind a newer one is skipped instead of putting the site back.

`check-live.ts` waits until the home page loads the build's scripts, whose names carry their content's hash, then checks what the hosting tests check over HTTP (`scripts/hosting.ts`): every page at its address and every file byte for byte, and the not-found page for addresses that aren't files. A deploy takes a few seconds to reach every location, so while anything is off it asks again every 10 seconds, for up to two minutes. It takes the zone's analytics beacon in the pages.

Deploying the website doesn't release the app: the stores get a version only when a release pull request is merged ([releasing](releasing.md)).

### Who deploys

The vault serves the deploy token only in runs Ali (AliOsm) started: his pushes to main, and his runs of the workflows by hand. When someone else pushes, the checks still run and set the status, and the run ends with a note instead of deploying. Re-running it doesn't help, as a re-run keeps the pusher's identity. Ali deploys it by running **Release web** on main (Actions, Run workflow, or `gh workflow run web.yml --ref main`), which deploys main's newest commit once its **Checks** passed.

### By hand

With your Wrangler login, from a clean checkout of a main commit:

```sh
mise exec -- bun run web:build
mise exec -- bun run web:deploy --message "$(git rev-parse HEAD)" --tag "$(git rev-parse --short=12 HEAD)"
mise exec -- bun scripts/check-live.ts
```

Always pass the full SHA as the message: without it, the next deploy stops because the live version doesn't record its commit.

To go back, revert the change on main: the revert is a new commit and deploys like any other. `mise exec -- ./node_modules/.bin/wrangler rollback` goes back at once, to a version that recorded its commit; the next push deploys main again.

### Vault access check

Run **Release please** on main with **access-check** ticked. It deploys nothing: it checks that the vault gives `web.yml`'s jobs the website's deploy token, and refuses them the store secrets, the upload key, the media bucket's upload key and other apps' deploy tokens.

## History

The `islam200qa-web` Worker was created once, before Terraform could give it a deploy token, by a bootstrap script that deployed the Flutter build (`scripts/web-bootstrap.ts`, removed with the Flutter app; see the website deployment pull request, #17). The custom domain then replaced Netlify's CNAME, and the site left Netlify.
