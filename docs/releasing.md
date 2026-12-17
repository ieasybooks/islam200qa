# Releasing

The app is released to the App Store, Google Play and AppGallery: [release-please](https://github.com/googleapis/release-please) versions it from the commit messages, and each version goes to the three stores, whose reviewers publish it. The website, islam200qa.ieasybooks.com, isn't part of this: it deploys from each main commit whose checks passed ([web deployment](web-deployment.md)).

The version is `apps/app/package.json`'s. `release-please-config.json` sets up `apps/app` as the repository's one component, tagged `v<version>`, and `.release-please-manifest.json` holds its released version. It has no component name (an empty `package-name` and no `component`), as its tags have none: with a name, release-please 17 tags it only while it's the one component, and once a second joined, a release pull request that raises only the app would go untagged. The iOS build number and the Android version code follow from the version ([ieasybooks/release](#the-shared-release-tooling): 1.2.3 builds as 1002003), set by `apps/app/app.config.ts`, so a release never needs one raised by hand. The Flutter app's 1.0.0 shipped by hand as version code 14 and 1.0.1 as 1000001; the Expo app starts at 2.0.0 (2000000).

The two platforms have different app IDs: `com.ieasybooks.islam200qa` on iOS (team KJ597HLVMB, App Store app 6843325425, named الإسلام في مئتي سؤال وجواب because another team's app holds الإسلام في ٢٠٠ سؤال وجواب and `com.easybooks.islam200qa`), and `com.easybooks.islam200qa` on Android.

## Commit messages

Commit titles follow [Conventional Commits](https://www.conventionalcommits.org/), and they decide the versions, whether a commit comes through a pull request or is pushed to main. With rebase merges every commit title counts; with squash merges, the pull request's title.

- `fix:` raises the patch version (2.0.0 → 2.0.1), and `feat:` the minor one (2.0.0 → 2.1.0). A breaking change (`feat!:`, or a `BREAKING CHANGE:` footer) raises the major one.
- `chore:`, `docs:`, `test:`, `ci:`, `build:`, `refactor:` and `style:` release nothing. A title that isn't a Conventional Commit releases nothing either, so a change to the app under one never reaches the stores until a later `fix:` or `feat:` does.

So everything that ships lives in `apps/app`, including the book the app bundles: `scripts/build-content.ts` builds `apps/app/src/content/book.json` from `data/sections` and `content/` in every check and build, and isn't committed. A `fix:` that changes only the root (scripts, tests, CI, `content/`) releases nothing, and the **Commits** check on pull requests (`.github/workflows/commits.yml`, `ieasybooks-release routing`) fails on one: every releasing commit, and a releasing title across the pull request's files, must change `apps/app`. A change to the book's text that should reach the stores goes with a change in `apps/app`, such as its release notes.

## Releasing

1. Merge commits to main. After each push, the **Release please** workflow (`.github/workflows/release-please.yml`) opens or updates the release pull request, **chore: release main**, with the new version in `apps/app/package.json` and `apps/app/CHANGELOG.md`.
2. Write that version's store release notes in `apps/app/store/release-notes/<version>/ar.txt` (at most 500 characters), and anything else in `apps/app/store/` that should change, in an ordinary pull request (`docs: …`, which releases nothing). The release pull request's **Release check** status fails until main has them. `bun run store:check` checks the same on your Mac, once `apps/app/package.json` has the new version.
3. Ali (`AliOsm`) squash-merges the release pull request. release-please tags the app (`v<version>`) and creates its GitHub release. In the same run, the workflow runs every check (`check.yml`) on the pushed commit, marks it with a **Checks** status saying how they ended, and once they passed deploys it to the website and releases the app (`release.yml`) from the commit release-please tagged. That's the pushed commit, unless the run for the merge tagged nothing (it failed, say) and a later push's run tagged it: that run then checks the tagged commit too, and releases the app once its own checks passed. Each release job checks out exactly that commit, never the tag by name, and first checks that the tag still points at it and that no newer release exists.

GitHub's checks on the release pull request wait for someone to approve them, since GitHub Actions opened it. They're not needed: the merge is checked on main before anything ships, and its **Release please** run keeps `bun.lock` in step with the new version and sets the **Release check** status.

Only Ali's merge ships, because the vault serves the release secrets only in runs he started. If someone else merges the release pull request, the tag, the GitHub release and the checks still run, and the run ends with a note instead of shipping. Ali then runs **Release app** (with **dry-run** unticked) on the `v` tag from the Actions tab.

Pushing a version tag by hand releases too: `v<version>`. The tag must match `apps/app/package.json`'s version on that commit, the commit's **Checks** status must say main's checks passed on it, so tag a commit from main, and no newer release may exist.

## What the release workflow does

| Job           | Runner | What it does                                                                                                                                                                                                                                                                                                                                                                      |
| ------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Check         | Linux  | Checks that the tag points at the commit being released (and, for a tag pushed by hand, that main's checks passed on it) and that no newer release exists, checks the version and `apps/app/store/` with the version's release notes, then builds the book and runs the typecheck and tests.                                                                                       |
| Build iOS     | macOS  | Builds the book, generates the Xcode project, signs the App Store build with the Apple Distribution certificate in a throwaway keychain (creating or reusing an App Store provisioning profile through the App Store Connect API), and uploads it to App Store Connect, leaving the App Store version to the next job.                                                             |
| App Store     | Linux  | Waits for Apple to process the build, pulls an older version still waiting for review or in review back out, then sends the listing, screenshots and reviewer notes and submits the version for review, released automatically once approved. A newer version in review stops it instead, untouched.                                                                             |
| Build Android | Linux  | Builds the book, generates the Android project and builds the AAB and APK for `armeabi-v7a`, `arm64-v8a` and `x86_64`, signed with the upload key the ieasybooks apps share (`apps/app/plugins/with-release-signing.js`), and checks the signer. Its Gradle downloads come from Google's mirror of Maven Central (`.github/gradle/maven-central-mirror.gradle`), which Maven Central's rate limit on GitHub's runners doesn't reach. |
| Google Play   | Linux  | Sends the AAB to the production track with the listing, release notes and changed images (fastlane supply). Managed Publishing is off, so Google publishes it once approved.                                                                                                                                                                                                       |
| AppGallery    | Linux  | `ieasybooks-release appgallery publish`: uploads the APK, updates the texts and any changed images, and submits the version, released once approved. While a version is still in review it stops before changing anything: cancel that review in AppGallery Connect and re-run.                                                                                                  |

The store jobs are independent: one failing doesn't stop the others. The native builds run only here, in releases and dry runs, never in a push's checks, which keeps the macOS minutes for releases; `check.yml` builds the book and runs the typecheck and tests, the website's build and hosting tests, `store check`, and checks that fastlane loads the lanes.

## When a release fails

A re-run keeps the identity of whoever started the run, so it gets the release secrets only for a run Ali started. Every job that uploads first checks that no newer release exists (`ieasybooks-release not-superseded`), and stops if one does.

| What failed                          | What to do                                                                                                                                                                                                                                  |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The checks on the release commit     | If it was a flaky check, **Re-run failed jobs** in that run: it re-runs the checks, then the release. If the commit is broken, fix it with a `fix:` commit and release the next version.                                                    |
| Build iOS                            | **Re-run failed jobs** builds and uploads again. App Store Connect refuses a build number it already has, so once an upload went through, a failure after it means releasing the next version.                                              |
| App Store                            | **Re-run failed jobs** reuses the uploaded build. If this version and build is already in review, it stops without submitting again.                                                                                                       |
| Build Android                        | Fix the cause and **Re-run failed jobs**: it builds again, and nothing has reached a store.                                                                                                                                                |
| Google Play                          | **Re-run failed jobs** uploads the AAB again in a new edit. That works when the failed run's edit wasn't committed; once Google has the version code, it refuses it, and the next version is the way out.                                    |
| AppGallery                           | **Re-run failed jobs** uploads and binds the APK again. While a version is in review it stops before changing anything: cancel that review in AppGallery Connect, then re-run.                                                             |
| Nothing shipped: someone else merged | Run **Release app** (dry-run unticked) on the `v` tag.                                                                                                                                                                                     |

The stores don't take an older version than one they have, so fix forward with a `fix:` commit and release the next version. A version still in review can be pulled out in App Store Connect, Google Play Console or AppGallery Connect.

## Dry runs

Any other `v*` tag is a dry run: push a throwaway one, such as `git tag v0-dry-run && git push origin v0-dry-run`, on the commit to test. Running the **Release app** workflow by hand on a `v*` tag is a dry run too, unless **dry-run** is unticked. A dry run builds and signs both apps and checks everything without releasing:

- App Store Connect validates the signed IPA without taking it, and the App Store job only reads the app. The IPA is built as the next patch version: App Store Connect refuses a version it has released and a build number it has, even only to validate them.
- Google Play checks the AAB and listing in an edit it never commits.
- AppGallery reports what it would upload, change and submit, and issues an upload URL without taking the APK.

A dry run needs the release notes of `apps/app/package.json`'s version, as `store check` does. Delete the throwaway tag afterwards: `git push origin :v0-dry-run && git tag -d v0-dry-run`. A dry run spends about 20 macOS minutes on the iOS build, the most expensive part of the Actions budget.

## The store listing

`apps/app/store/` holds everything the stores show besides the app itself, in Arabic only, in [ieasybooks/release](https://github.com/ieasybooks/release)'s format (its README lists every file and limit). Each release sends it to the stores and overwrites edits made in their consoles, so change the listing here.

- `store.json`: the app's name in messages, the Arabic listing's locale in each store, the App Store's links and copyright holder ("<year> الكتب المُيسّرة" on every release), the AppGallery app ID, and in `audit` the settings a release doesn't send: the App Store age rating, Google Play's contact details, and AppGallery's rating and privacy links. Each store job checks them with `ieasybooks-release store audit` before uploading, and stops if the console differs.
- `ar/`: the name on Google Play and AppGallery (`name.txt`, which AppGallery also needs to equal the label under the icon), the App Store's name, subtitle and keywords, and the short and long descriptions.
- `release-notes/<version>/ar.txt`, and the reviewers' notes in `review-notes/`.
- `screenshots/`: the App Store's iPhone and iPad screenshots, Google Play's icon, feature graphic and screenshots, and AppGallery's icon and screenshots.

## Secrets

The release workflow gets everything from the ieasybooks vault through [`ieasybooks/vault`](https://github.com/ieasybooks/vault). `cloudflare/vault-secrets.tf` in ieasybooks/infrastructure gives the app its callers (`local.release_apps.islam200qa`): the store secrets and the shared upload key go to `release.yml`, on `v*` tags and as called by `release-please.yml` on main, in runs Ali started. The website's deploy token, `ISLAM200QA_WEB_DEPLOY_TOKEN`, goes to `web.yml` only ([web deployment](web-deployment.md)), and the media upload keys to no workflow.

| Secret                                                                      | Used for                                                                          |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `APPLE_API_KEY`                                                             | App Store Connect: profiles, upload, listing and submission                       |
| `APPLE_DISTRIBUTION_CERTIFICATE`, `APPLE_DISTRIBUTION_CERTIFICATE_PASSWORD` | Signing the iOS app                                                               |
| `ANDROID_UPLOAD_KEYSTORE`, `ANDROID_UPLOAD_KEYSTORE_PASSWORD`               | Signing the AAB and APK: the upload key the ieasybooks apps share (alias `upload`) |
| `GOOGLE_PLAY_SERVICE_ACCOUNT`                                               | Google Play                                                                       |
| `APPGALLERY_CONNECT_SERVICE_ACCOUNT`                                        | AppGallery                                                                        |

To check those rules, run **Release please** by hand on main with **access-check** ticked (`gh workflow run release-please.yml --ref main -f access-check=true`). It releases nothing: `release.yml`'s and `web.yml`'s access checks each ask the vault for their own secrets, which must be served, and for each other's and other apps' keys and tokens, which must be refused because no rule matches. Run it after changing the vault's rules.

## Before the first App Store release

The App Store record exists (created on 5 December 2026). What a release doesn't set is filled in once in App Store Connect: App Privacy (no data collected), the age rating questionnaire (4+, as `store.json`'s audit expects), the price (free), the availability, the category (Education) and the content rights. Then push a dry run tag (above) to check everything before the first release.

## The shared release tooling

The release commands and the App Store review helper come from [ieasybooks/release](https://github.com/ieasybooks/release), which ieasybooks apps share, pinned to one commit in three places:

- `@ieasybooks/release` in `package.json`, for the `ieasybooks-release` command;
- `@ieasybooks/release` in `apps/app/package.json`, whose `app.config.ts` imports the build numbers;
- the `ieasybooks-release` gem in the `Gemfile`, which the Fastfile's submit lane uses.

The workflows run the command from `node_modules/.bin`, never through `bunx` or `npx`, which would download whatever npm has under that name if the package were missing. To take a newer version, change all three to the same commit in one pull request, then run `mise exec -- bun install` and `mise exec -- bundle lock`. Its README describes each command and the store folder's format.

## Running the steps on a Mac

`mise install` installs the pinned Bun, Node, Ruby and Java, then `mise exec -- bun install` and `mise exec -- bundle install`. `mise run check` runs what `check.yml` does, but for the website's checks, which `mise run check:web` runs. With the secrets from `mise run vault:run` in ieasybooks/infrastructure, the lanes in `fastlane/Fastfile` and `node_modules/.bin/ieasybooks-release appgallery publish --app apps/app <apk>` run as they do in the workflow; pass `dry_run:true` (or `--dry-run`) to check without releasing.
