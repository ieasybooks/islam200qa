export const APP_NAME = "الإسلام في ٢٠٠ سؤال وجواب";
export const APP_NAME_EN = "Islam in 200 Q&A";
export const SITE = "https://islam200qa.ieasybooks.com";

/** The preview a link to the website shows, but for a lesson's, which is its poster (lib/meta). scripts/og-card.ts draws it. */
export const OG_CARD = { path: "/og-card.png", width: 1200, height: 630 } as const;

/** The address to share for the apps: a phone goes on to its store, anything else gets the stores' badges (lib/stores). */
export const APP_PATH = "/app";

export type Section = { path: string; title: string };

/** The app's sections: phones' tabs and wide windows' sidebar list them, and each page is titled by its own. */
export const SECTIONS = {
  book: { path: "/", title: "الدروس" },
  search: { path: "/search", title: "البحث" },
  saved: { path: "/saved", title: "المحفوظات" },
  downloads: { path: "/downloads", title: "التنزيلات" },
  settings: { path: "/settings", title: "الإعدادات" },
} satisfies Record<string, Section>;

export const lessonPath = (id: string) => `/${id}`;
export const chapterPath = (id: number) => `/chapters/${id}`;
export const infoPath = (id: string, lang: "ar" | "en") => (lang === "en" ? `/en/${id}` : `/${id}`);

/** What a path addresses, of the book: a chapter, or what may be a lesson (its id). */
export function bookPath(pathname: string): { chapter: number } | { lesson: string } | null {
  const [first = "", second] = pathname.split("/").slice(1);
  if (first === "chapters" && second) return { chapter: Number(second) };
  return first && !second ? { lesson: first } : null;
}
