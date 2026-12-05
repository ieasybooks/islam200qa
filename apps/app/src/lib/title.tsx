// The apps show no page titles: those are the website's (title.web.tsx). On iPhones,
// expo-router's Head would also give each page a web address for Handoff, which needs the
// site's address in the app's config; without it a release build shows an alert on every page.
export function Title(_: { page?: string; description?: string; en?: boolean }) {
  return null;
}
