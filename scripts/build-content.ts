// Builds the app's book (apps/app/src/content/book.json, the shape lib/book.ts reads) from the
// book's text (data/sections/<page>.txt), its chapters (content/chapters.json, by page), the
// videos' lengths (content/durations.json, by YouTube id) and the downloads' sizes
// (content/media.json, from scripts/media.ts).
//
// Each page is a heading and one or more questions, each with its answer and its video
// ("EXP:YTV=<YouTube id>,GDR=<Drive id>"), then a blank line and the page's footnotes. The first
// page is the book's introduction and the last its conclusion: their text has no question.
// Questions are numbered 1–223 in the book's order, as the book and the videos number them.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { cited, noteNumber, plain } from "../apps/app/src/lib/answer";
import { ar } from "../apps/app/src/lib/ar";
import { lessonsIn, type Book, type Chapter, type Lesson, type Node } from "../apps/app/src/lib/shape";

const root = join(import.meta.dir, "..");
const SECTIONS = join(root, "data/sections");

type ChapterSource = number | { title: string; pages: [number, number] } | { title: string; children: ChapterSource[] };
type Block = { q: string; a: string[]; yt: string };
type Source = Omit<Lesson, "size">;

/** The introduction and the conclusion: the book's first page and its last. */
const EDGES = { intro: { label: "المقدمة", title: "مقدمة الكتاب" }, conclusion: { label: "الخاتمة", title: "خاتمة الكتاب" } };

function readPage(page: number) {
  const lines = readFileSync(join(SECTIONS, `${page}.txt`), "utf8").replace(/\r/g, "").replace(/\n+$/, "").split("\n");
  const blocks: Block[] = [];
  const notes: string[] = [];
  let inNotes = false;
  let cur: Block | null = null;
  for (const line of lines.slice(1)) {
    if (line.trim() === "") {
      inNotes = true;
      continue;
    }
    if (inNotes) {
      notes.push(line.trim());
      continue;
    }
    if (line.startsWith("س:")) {
      cur = { q: line.slice(2).trim(), a: [], yt: "" };
      blocks.push(cur);
      continue;
    }
    if (line.startsWith("EXP:")) {
      const media = Object.fromEntries(line.slice(4).split(",").map((kv) => kv.split("=") as [string, string]));
      if (!cur || !media.YTV) throw new Error(`page ${page}: a video without a question`);
      cur.yt = media.YTV;
      continue;
    }
    if (!cur) {
      cur = { q: "", a: [], yt: "" };
      blocks.push(cur);
    }
    cur.a.push(line.replace(/^جـ:\s*/, "").trim());
  }
  for (const b of blocks) if (!b.yt) throw new Error(`page ${page}: a question without a video`);
  return { blocks, notes };
}

/** The book's lessons, in order, and its chapters: everything but the downloads' sizes. */
export function readBook(): { lessons: Source[]; chapters: Chapter[] } {
  const pages = readdirSync(SECTIONS).filter((f) => /^\d+\.txt$/.test(f)).length;
  const durations = JSON.parse(readFileSync(join(root, "content/durations.json"), "utf8")) as Record<string, number>;
  const tree = JSON.parse(readFileSync(join(root, "content/chapters.json"), "utf8")) as ChapterSource[];

  const lessons: Source[] = [];
  const byPage = new Map<number, string[]>();
  let n = 0;
  for (let page = 1; page <= pages; page++) {
    const { blocks, notes } = readPage(page);
    // A question can cite a footnote too, as its answer does.
    const citing = (b: (typeof blocks)[number]) => [b.q, ...b.a].flatMap(cited);
    const citedOnPage = new Set(blocks.flatMap(citing));
    const ids: string[] = [];
    blocks.forEach((b, i) => {
      const edge = page === 1 ? EDGES.intro : page === pages ? EDGES.conclusion : null;
      const id = page === 1 ? "intro" : page === pages ? "conclusion" : String(++n);
      const dur = durations[b.yt];
      if (dur === undefined) throw new Error(`no length for video ${b.yt}`);
      // A page's footnotes go with the question whose answer cites them; any it doesn't cite go with the page's last.
      const mine = new Set(citing(b));
      const own = notes.filter((note) => {
        const num = noteNumber(note);
        return num && citedOnPage.has(num) ? mine.has(num) : i === blocks.length - 1;
      });
      // A question reads as plain text wherever it shows (lists, search, the lesson's heading):
      // a verse it quotes between ﴿﴾, without its footnote's mark.
      const name = edge ?? { label: `السؤال ${ar(n)}`, title: plain(b.q) };
      lessons.push({ id, n: edge ? 0 : n, ...name, a: b.a, notes: own, dur, yt: b.yt, chapter: 0, trail: [] });
      ids.push(id);
    });
    byPage.set(page, ids);
  }
  if (n !== 223) throw new Error(`expected 223 questions, found ${n}`);

  const lessonById = new Map(lessons.map((l) => [l.id, l]));
  const place = (ids: string[], chapter: number, trail: string[]) => {
    for (const id of ids) Object.assign(lessonById.get(id)!, { chapter, trail });
  };

  const run = (pages: [number, number]) => {
    const ids: string[] = [];
    for (let p = pages[0]; p <= pages[1]; p++) ids.push(...byPage.get(p)!);
    return ids;
  };

  function nodes(src: ChapterSource[], chapter: number, trail: string[]): Node[] {
    return src.map((s) => {
      if (typeof s === "number") {
        const ids = byPage.get(s)!;
        place(ids, chapter, trail);
        return { lessons: ids };
      }
      if ("pages" in s) {
        const ids = run(s.pages);
        place(ids, chapter, [...trail, s.title]);
        return { title: s.title, children: [{ lessons: ids }] };
      }
      return { title: s.title, children: nodes(s.children, chapter, [...trail, s.title]) };
    });
  }

  const chapters: Chapter[] = [];
  for (const s of tree) {
    if (typeof s === "number") continue; // The introduction and the conclusion stand alone.
    const id = chapters.length + 1;
    let body: Node[];
    if ("pages" in s) {
      // A chapter that is one run of pages: its lessons, with no heading but the chapter's title.
      const ids = run(s.pages);
      place(ids, id, []);
      body = [{ lessons: ids }];
    } else body = nodes(s.children, id, []);
    chapters.push({ id, title: s.title, lessons: lessonsIn(body), children: body });
  }
  return { lessons, chapters };
}

if (import.meta.main) {
  const sizes = JSON.parse(readFileSync(join(root, "content/media.json"), "utf8")) as Record<string, Lesson["size"]>;
  const { lessons, chapters } = readBook();
  const book: Book = {
    lessons: lessons.map((l) => {
      const size = sizes[l.id];
      if (!size) throw new Error(`no media for lesson ${l.id}: bun run media:build`);
      return { ...l, size };
    }),
    chapters,
  };
  // The folder holds only this file, which isn't committed, so a fresh checkout has no folder.
  const out = join(root, "apps/app/src/content/book.json");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(book));
  const total = book.lessons.reduce((s, l) => s + l.dur, 0);
  console.log(`${book.lessons.length} lessons, ${chapters.length} chapters, ${Math.round(total / 60)} min → ${out}`);
}
