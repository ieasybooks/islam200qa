import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
import type { ReactNode } from "react";
import { RESPONSIVE_CSS } from "../lib/responsive";
import { APP_NAME, APP_PATH, SITE } from "../lib/site";
import { APP_STORE_ID, appBanner, smartBannerArgument, storeRedirect } from "../lib/stores";
import { day, night, paletteCss } from "../lib/theme";

// The document around every web page, rendered ahead of time. The colours are CSS custom
// properties for both themes (lib/theme), so each page shows in the reader's theme at once.
// Keyboard focus is ringed in the accent; a click or a tap draws no ring. A search field, focused
// as its page opens, only turns its edge to the accent. A phone's browser gets the app bar above
// the page, or Safari's own banner (lib/stores).
const BANNER_HEIGHT = 60;

const css = `
${paletteCss()}
${RESPONSIVE_CSS}
html, body { height: 100%; background: var(--bg); }
body { overflow: hidden; margin: 0; }
#root { display: flex; height: 100%; height: 100dvh; flex: 1; }
:focus { outline: none; }
:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }
[data-field] :focus-visible { outline: none; }
[data-field]:has(:focus-visible) { border-color: var(--acc) !important; }
/* The app bar on phones' browsers (lib/stores appBanner), above the app, which makes room for it. */
#app-banner { display: none; }
html[data-app-banner] #app-banner {
  display: flex; position: fixed; z-index: 10; top: 0; left: 0; right: 0; height: ${BANNER_HEIGHT}px; box-sizing: border-box;
  align-items: center; gap: 10px; padding: 0 12px;
  background: var(--s1); color: var(--ink); border-bottom: 1px solid var(--line);
  font-family: IBMPlexSansArabic_400Regular, system-ui, sans-serif;
}
html[data-app-banner] #root { margin-top: ${BANNER_HEIGHT}px; height: calc(100% - ${BANNER_HEIGHT}px); height: calc(100dvh - ${BANNER_HEIGHT}px); }
#app-banner button {
  flex: none; display: grid; place-items: center; width: 32px; height: 32px; margin: 0; padding: 0;
  border: 0; border-radius: 50%; background: none; color: var(--ink2); cursor: pointer;
}
#app-banner img { flex: none; width: 40px; height: 40px; border-radius: 9px; border: 1px solid var(--line); }
#app-banner p { flex: 1; min-width: 0; margin: 0; display: flex; flex-direction: column; line-height: 1.35; }
#app-banner strong { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-family: IBMPlexSansArabic_500Medium, system-ui, sans-serif; font-weight: normal; font-size: 14px; }
#app-banner span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 12px; color: var(--ink2); }
#app-banner a {
  flex: none; padding: 7px 18px; border-radius: 999px; text-decoration: none;
  font-family: IBMPlexSansArabic_500Medium, system-ui, sans-serif; font-size: 14px;
  background: var(--acc); color: var(--on-acc);
}
`;

const BANNER_TEXTS = { name: APP_NAME, text: "شاهد الدروس واستمع إليها في التطبيق", open: "فتح", close: "إغلاق" };

export default function Root({ children, pathname }: { children: ReactNode; pathname: string }) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  const appPage = pathname === APP_PATH;
  return (
    <html {...htmlAttributes} lang="ar" dir="rtl">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        {/* /app sends a phone on to its store before the app's scripts run (React puts the page's
            meta and preload tags ahead of every script). */}
        {appPage && <script dangerouslySetInnerHTML={{ __html: storeRedirect }} />}
        {/* Elsewhere, Safari's own banner offers the app on iPhones and iPads, and opens it at the
            page; other phones' browsers get the app bar (below). */}
        {!appPage && <meta name="apple-itunes-app" content={`app-id=${APP_STORE_ID}`} />}
        {!appPage && <script dangerouslySetInnerHTML={{ __html: smartBannerArgument(SITE) }} />}
        <meta name="theme-color" content={day.bg} media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content={night.bg} media="(prefers-color-scheme: dark)" />
        <meta name="apple-mobile-web-app-title" content={APP_NAME} />
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: css }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {!appPage && (
          <>
            <aside id="app-banner">
              <button type="button">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
              <img alt="" width={40} height={40} />
              <p>
                <strong />
                <span />
              </p>
              <a href={APP_PATH} />
            </aside>
            <script dangerouslySetInnerHTML={{ __html: appBanner(BANNER_TEXTS) }} />
          </>
        )}
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
