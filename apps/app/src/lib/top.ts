// A tab tapped while its page shows takes that page back to its top.
const pages = new Set<(path: string) => void>();

export const scrollToTop = (path: string) => pages.forEach((page) => page(path));

/** Calls `top` when the tab for `path` is tapped while its page shows. */
export function onTabAgain(top: (path: string) => void) {
  pages.add(top);
  return () => void pages.delete(top);
}
