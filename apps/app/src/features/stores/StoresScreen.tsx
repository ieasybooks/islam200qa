import { Redirect } from "expo-router";

/** The apps have no use for the page that leads to them (StoresScreen.web.tsx): a link to it opens the book. */
export function StoresScreen() {
  return <Redirect href="/" />;
}
