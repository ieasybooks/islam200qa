import type { IconName } from "../../components/icons";
import { infoPath } from "../../lib/site";
import { PAGES, type PageId } from "./texts";

/** The pages, in the order the sidebar, the settings and each page's footer list them. */
const INFO_PAGES: { id: PageId; icon: IconName }[] = [
  { id: "about", icon: "info" },
  { id: "privacy", icon: "shield" },
  { id: "terms", icon: "doc" },
  { id: "support", icon: "mail" },
];

export const infoLinks = (lang: "ar" | "en") => INFO_PAGES.map((x) => ({ ...x, label: PAGES[x.id][lang].label, path: infoPath(x.id, lang) }));
