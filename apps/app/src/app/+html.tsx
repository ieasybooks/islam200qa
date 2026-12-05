import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
import type { ReactNode } from "react";
import { RESPONSIVE_CSS } from "../lib/responsive";
import { APP_NAME, APP_PATH } from "../lib/site";
import { storeRedirect } from "../lib/stores";
import { day, night, paletteCss } from "../lib/theme";

// The document around every web page, rendered ahead of time. The colours are CSS custom
// properties for both themes (lib/theme), so each page shows in the reader's theme at once.
// Keyboard focus is ringed in the accent; a click or a tap draws no ring. A search field, focused
// as its page opens, only turns its edge to the accent.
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
`;

export default function Root({ children, pathname }: { children: ReactNode; pathname: string }) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html {...htmlAttributes} lang="ar" dir="rtl">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        {/* /app sends a phone on to its store before the app's scripts run (React puts the page's
            meta and preload tags ahead of every script). */}
        {pathname === APP_PATH && <script dangerouslySetInnerHTML={{ __html: storeRedirect }} />}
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
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
