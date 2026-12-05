// What a web page says about itself in its <head>: its title, its description, and the preview a
// shared link shows (Open Graph). Routes export it as generateMetadata, which writes it into the
// page rendered ahead of time; lib/nav's Title keeps the title right as the reader moves on.
import type { Metadata } from "expo-router/server";
import { ar, countLessons, length } from "./ar";
import { answerText, chapter, heading, LECTURER, lesson, QUESTIONS, seconds } from "./book";
import { mediaUrl } from "./media";
import { APP_NAME, APP_NAME_EN, chapterPath, infoPath, lessonPath, SITE, type Section } from "./site";
import { PAGES, type PageId } from "../features/about/texts";

/** A page's title, then the app's name. */
export const titleOf = (page?: string, en?: boolean) => {
  const app = en ? APP_NAME_EN : APP_NAME;
  return page ? `${page} · ${app}` : app;
};

export const HOME_DESCRIPTION = `العقيدة الإسلامية في ${ar(QUESTIONS)} سؤالًا وجوابًا، لكل سؤال درس مصوّر تشاهده أو تستمع إليه، بشرح ${LECTURER}.`;

export const NOT_FOUND = "الصفحة غير موجودة";

function meta({ page, description = HOME_DESCRIPTION, path, image, en }: { page?: string; description?: string; path?: string; image?: string; en?: boolean }): Metadata {
  const title = titleOf(page, en);
  return {
    title,
    description,
    openGraph: {
      title: page ?? title,
      description,
      siteName: en ? APP_NAME_EN : APP_NAME,
      locale: en ? "en_US" : "ar_AR",
      type: "website",
      ...(path ? { url: `${SITE}${path}` } : null),
      ...(image ? { images: image } : null),
    },
    twitter: { card: image ? "summary_large_image" : "summary" },
  };
}

export const homeMeta = () => meta({ path: "/" });

export const sectionMeta = (s: Section) => meta({ page: s.title, path: s.path });

export function lessonMeta(id: string): Metadata {
  const l = lesson(id);
  if (!l) return meta({ page: NOT_FOUND });
  return meta({ page: heading(l), description: answerText(l).slice(0, 180), path: lessonPath(l.id), image: mediaUrl(l.id, "poster") });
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
