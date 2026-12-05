// What a web page says about itself in its <head>: its title, its description, and the preview a
// shared link shows (Open Graph). Routes export it as generateMetadata, which writes it into the
// page rendered ahead of time; lib/title's Title keeps the title right as the reader moves on.
import type { Metadata } from "expo-router/server";
import { ar, countLessons, length } from "./ar";
import { answerText, chapter, heading, LECTURER, lesson, QUESTIONS, seconds } from "./book";
import { mediaUrl, POSTER_WIDTH } from "./media";
import { APP_NAME, APP_NAME_EN, APP_PATH, chapterPath, infoPath, lessonPath, OG_CARD, SITE, type Section } from "./site";
import { PAGES, type PageId } from "../features/about/texts";

/** A page's title, then the app's name. */
export const titleOf = (page?: string, en?: boolean) => {
  const app = en ? APP_NAME_EN : APP_NAME;
  return page ? `${page} · ${app}` : app;
};

export const HOME_DESCRIPTION = `العقيدة الإسلامية في ${ar(QUESTIONS)} سؤالًا وجوابًا، لكل سؤال درس مصوّر تشاهده أو تستمع إليه، بشرح ${LECTURER}.`;

export const NOT_FOUND = "الصفحة غير موجودة";

/** A preview image, with its size and what it shows. */
type MetadataImage = Extract<NonNullable<NonNullable<Metadata["openGraph"]>["images"]>, { url: string }>;

/** The app's banner, which a link to any page but a lesson's shows. */
const card = (en?: boolean): MetadataImage => ({
  url: `${SITE}${OG_CARD.path}`,
  width: OG_CARD.width,
  height: OG_CARD.height,
  type: "image/png",
  alt: en ? `${APP_NAME_EN}: the book A'lam al-Sunnah al-Manshurah, explained in video and audio` : `${APP_NAME}: أعلام السنة المنشورة، بشرح مرئي ومسموع`,
});

function meta({
  page,
  description = HOME_DESCRIPTION,
  path,
  en,
  image = card(en),
  index = true,
}: {
  page?: string;
  description?: string;
  path?: string;
  image?: MetadataImage;
  en?: boolean;
  /** Whether search engines may list the page. */
  index?: boolean;
}): Metadata {
  const title = titleOf(page, en);
  return {
    title,
    description,
    ...(index ? null : { robots: { index: false } }),
    openGraph: {
      title: page ?? title,
      description,
      siteName: en ? APP_NAME_EN : APP_NAME,
      locale: en ? "en_US" : "ar_AR",
      type: "website",
      ...(path ? { url: `${SITE}${path}` } : null),
      images: image,
    },
    twitter: { card: "summary_large_image" },
  };
}

export const homeMeta = () => meta({ path: "/" });

/**
 * Search, which shows nothing until the reader asks, and saved lessons, downloads and settings,
 * the reader's own on their device: search engines leave them out, as the sitemap does (scripts/sitemap.ts).
 */
export const sectionMeta = (s: Section) => meta({ page: s.title, path: s.path, index: false });

export function lessonMeta(id: string): Metadata {
  const l = lesson(id);
  if (!l) return meta({ page: NOT_FOUND });
  const poster = { url: mediaUrl(l.id, "poster"), width: POSTER_WIDTH, height: (POSTER_WIDTH * 9) / 16, type: "image/jpeg", alt: `${LECTURER} في درس ${heading(l)}` };
  return meta({ page: heading(l), description: answerText(l).slice(0, 180), path: lessonPath(l.id), image: poster });
}

export function chapterMeta(id: number): Metadata {
  const c = chapter(id);
  if (!c) return meta({ page: NOT_FOUND });
  return meta({ page: c.title, description: `${countLessons(c.lessons.length)} في ${length(seconds(c.lessons))}، من ${APP_NAME}.`, path: chapterPath(c.id) });
}

export function infoMeta(page: PageId, lang: "ar" | "en"): Metadata {
  const t = PAGES[page][lang];
  return meta({ page: t.title, description: t.lead, en: lang === "en", path: infoPath(page, lang) });
}

export const notFoundMeta = () => meta({ page: NOT_FOUND });

/** The page that leads to the apps (app/app.tsx): an address to share, so search engines leave it out. */
export const APP_PAGE = { title: "التطبيق", heading: `تطبيق ${APP_NAME}` };
export const appMeta = () =>
  meta({ page: APP_PAGE.title, description: `حمّل تطبيق ${APP_NAME} من App Store وGoogle Play وAppGallery.`, path: APP_PATH, index: false });
