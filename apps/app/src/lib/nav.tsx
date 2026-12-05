import { router } from "expo-router";

/** Back, or home for a page opened directly (a shared link). */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}
