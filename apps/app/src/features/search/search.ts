import { answerText, LESSONS, type Lesson } from "../../lib/book";

// Search: Arabic without its marks (harakat, Quranic signs, tatweel), the letters people type for
// one another made one.
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const fold = (s: string) =>
  s
    .replace(MARKS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي");

/** Text folded for search, with where each folded character came from. */
function folded(text: string): { s: string; at: number[] } {
  let s = "";
  const at: number[] = [];
  for (let i = 0; i < text.length; i++)
    for (const c of fold(text[i]!)) {
      s += c;
      at.push(i);
    }
  return { s, at };
}

export type Hit = { lesson: Lesson; where: "q" | "a"; text: string; marks: [number, number][] };

// Built on the first search, not when the app starts.
let index: { l: Lesson; answer: string; q: ReturnType<typeof folded>; a: ReturnType<typeof folded> }[] | null = null;
const getIndex = () =>
  (index ??= LESSONS.map((l) => {
    const answer = answerText(l);
    return { l, answer, q: folded(l.title), a: folded(answer) };
  }));

/** A window of `text` around a match, cut at spaces, with the match's place in it. */
const ROOM = 70;
function snippet(text: string, start: number, end: number): { text: string; mark: [number, number] } {
  let from = Math.max(0, start - ROOM);
  let to = Math.min(text.length, end + ROOM * 1.6);
  if (from > 0) from = text.indexOf(" ", from) + 1 || from;
  if (to < text.length) to = text.lastIndexOf(" ", to) > end ? text.lastIndexOf(" ", to) : to;
  const pre = from > 0 ? "… " : "";
  const post = to < text.length ? " …" : "";
  return { text: pre + text.slice(from, to) + post, mark: [start - from + pre.length, end - from + pre.length] };
}

/** Lessons whose question or answer has `query`, questions first; null for a query too short to search. */
export function search(query: string): Hit[] | null {
  const needle = fold(query.trim()).replace(/\s+/g, " ");
  if (needle.length < 2) return null;
  const inQ: Hit[] = [];
  const inA: Hit[] = [];
  for (const { l, answer, q, a } of getIndex()) {
    const qi = q.s.indexOf(needle);
    if (qi >= 0) {
      const marks: [number, number][] = [];
      for (let i = qi; i >= 0; i = q.s.indexOf(needle, i + needle.length)) marks.push([q.at[i]!, q.at[i + needle.length - 1]! + 1]);
      inQ.push({ lesson: l, where: "q", text: l.title, marks });
      continue;
    }
    const ai = a.s.indexOf(needle);
    if (ai >= 0) {
      const s = snippet(answer, a.at[ai]!, a.at[ai + needle.length - 1]! + 1);
      inA.push({ lesson: l, where: "a", text: s.text, marks: [s.mark] });
    }
  }
  return [...inQ, ...inA];
}
