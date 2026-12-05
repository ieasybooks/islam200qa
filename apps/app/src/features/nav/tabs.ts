import type { IconName } from "../../components/icons";
import { lesson } from "../../lib/book";
import { canDownload } from "../../lib/downloads";
import { bookPath, SECTIONS, type Section } from "../../lib/site";

export type Link = Section & { icon: IconName };

const book: Link = { ...SECTIONS.book, icon: "list" };
const search: Link = { ...SECTIONS.search, icon: "search" };
const rest: Link[] = [{ ...SECTIONS.saved, icon: "bm" }, ...(canDownload ? [{ ...SECTIONS.downloads, icon: "dl" as const }] : []), { ...SECTIONS.settings, icon: "set" }];

/** Phones' tabs. Search opens from the book's page. */
export const TABS: Link[] = [book, ...rest];
/** Wide windows' sidebar. */
export const LINKS: Link[] = [book, search, ...rest];

/** The link a page is under: lessons and chapters are the book's; the info pages are under none. */
export function linkOf(pathname: string): Link | undefined {
  const link = LINKS.find((t) => t.path === pathname);
  if (link) return link;
  const at = bookPath(pathname);
  return at && ("chapter" in at || lesson(at.lesson)) ? book : undefined;
}
