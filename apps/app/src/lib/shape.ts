// The book's shape: what scripts/build-content.ts writes into content/book.json and lib/book.ts reads.
import type { Kind } from "./media";

export type Lesson = {
  /** Its address: "intro", "1"–"223" or "conclusion". */
  id: string;
  /** Its question's number, 0 for the introduction and the conclusion. */
  n: number;
  /** "السؤال ١٤", "المقدمة". */
  label: string;
  /** The question, or what the introduction or the conclusion is. */
  title: string;
  a: string[];
  notes: string[];
  /** The video's length, in seconds. */
  dur: number;
  yt: string;
  /** Its chapter (1–7), 0 for the introduction and the conclusion. */
  chapter: number;
  /** The headings it sits under inside its chapter, outermost first. */
  trail: string[];
  /** Its downloads' sizes, in bytes. */
  size: Record<Kind, number>;
};

/** A chapter's contents: headings, each holding lessons and other headings. */
export type Node = { title: string; children: Node[] } | { lessons: string[] };
export type Chapter = { id: number; title: string; lessons: string[]; children: Node[] };
export type Book = { lessons: Lesson[]; chapters: Chapter[] };

export const lessonsIn = (nodes: Node[]): string[] => nodes.flatMap((n) => ("lessons" in n ? n.lessons : lessonsIn(n.children)));
