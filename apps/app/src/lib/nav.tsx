import { router } from "expo-router";
import Head from "expo-router/head";
import { titleOf } from "./meta";

/** Back, or home for a page opened directly (a shared link). */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

/** The page's title, after which the app's name, and what search engines show under it, as the reader moves between pages (lib/meta writes them into pages rendered ahead of time). */
export function Title({ page, description, en }: { page?: string; description?: string; en?: boolean }) {
  return (
    <Head>
      <title>{titleOf(page, en)}</title>
      {description ? <meta name="description" content={description} /> : null}
    </Head>
  );
}
