// The book: 223 questions in seven chapters, between an introduction and a conclusion. It's built
// into the app (content/book.json, from scripts/build-content.ts), so it reads offline.
import raw from "../content/book.json";
import { plain } from "./answer";
import { ar } from "./ar";
import type { Kind } from "./media";
import type { Book, Chapter, Lesson } from "./shape";

export { lessonsIn, type Chapter, type Lesson, type Node } from "./shape";

const book = raw as Book;
export const LESSONS = book.lessons;
export const CHAPTERS = book.chapters;
export const INTRO = LESSONS[0]!;
export const OUTRO = LESSONS.at(-1)!;
export const QUESTIONS = LESSONS.filter((l) => l.n).length;
export const TOTAL_SECONDS = LESSONS.reduce((s, l) => s + l.dur, 0);
export const LECTURER = "الشيخ إبراهيم رفيق";

const byId = new Map(LESSONS.map((l, i) => [l.id, i] as const));

export const lesson = (id: string): Lesson | undefined => LESSONS[byId.get(id) ?? -1];
export const nextOf = (id: string): Lesson | undefined => LESSONS[(byId.get(id) ?? -2) + 1];
export const chapter = (id: number): Chapter | undefined => CHAPTERS.find((c) => c.id === id);

/** Label and title together: "السؤال ١٤: …", or "مقدمة الكتاب", whose label would repeat it. */
export const heading = (l: Lesson) => (l.n ? `${l.label}: ${l.title}` : l.title);

export const badge = (l: Lesson) => (l.n ? ar(l.n) : "•");

export const place = (l: Lesson): string | undefined => l.trail.at(-1) ?? chapter(l.chapter)?.title;

/** Where a lesson sits in the book: its chapter, then its headings. The introduction and the conclusion sit in none. */
export const crumb = (l: Lesson): string | undefined => {
  const c = chapter(l.chapter);
  return c && [c.title, ...l.trail].join(" · ");
};

/** The answer to read without its markup, as search and search engines see it. */
export const answerText = (l: Lesson) => l.a.map(plain).join(" ");

/** The lessons under the same heading; the introduction and the conclusion sit under none. */
export const siblings = (l: Lesson): Lesson[] =>
  l.chapter ? LESSONS.filter((x) => x.chapter === l.chapter && x.trail.join("|") === l.trail.join("|")) : [l];

/** The questions a chapter spans. */
export function range(c: Chapter): string {
  const first = lesson(c.lessons[0]!)!;
  const last = lesson(c.lessons.at(-1)!)!;
  return `${ar(first.n)}–${ar(last.n)}`;
}

export const seconds = (ids: string[]) => ids.reduce((s, id) => s + (lesson(id)?.dur ?? 0), 0);
export const bytes = (ids: string[], kind: Kind) => ids.reduce((s, id) => s + (lesson(id)?.size[kind] ?? 0), 0);
