// The app's book and what reads it: the built book matches its sources, search finds Arabic however
// it's marked, and answers read without their markup.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { search } from "../apps/app/src/features/search/search";
import { plain } from "../apps/app/src/lib/answer";
import { countLessons } from "../apps/app/src/lib/ar";
import { readBook } from "./build-content";

const root = join(import.meta.dir, "..");
const built = JSON.parse(readFileSync(join(root, "apps/app/src/content/book.json"), "utf8"));

test("the app's book is built from the sources as they are (bun run content:build)", () => {
  const { lessons, chapters } = readBook();
  expect(built.chapters).toEqual(chapters);
  expect(built.lessons.map(({ size: _, ...l }: { size: unknown }) => l)).toEqual(lessons);
});

describe("search", () => {
  test("finds words however they're marked, questions first", () => {
    const hits = search("الشفاعة")!;
    expect(hits.length).toBeGreaterThan(2);
    expect(hits[0]!.where).toBe("q");
    expect(search("الشَّفَاعَةِ")!.length).toBe(hits.length);
  });

  test("finds words inside verses, and shows them without markup", () => {
    const hit = search("خلقنا السماء")!.find((h) => h.where === "a")!;
    expect(hit.text).toContain("﴿");
    expect(hit.text).not.toMatch(/[{}]/);
    const [a, b] = hit.marks[0]!;
    expect(hit.text.slice(a, b)).toContain("خَلَقْنَا");
  });

  test("waits for two letters", () => {
    expect(search("ش")).toBeNull();
    expect(search("َُ")).toBeNull();
  });
});

test("an answer reads without its markup: verses in ﴿﴾, references kept, footnote marks gone", () => {
  expect(plain("قال تعالى: {إِنَّ الدِّينَ} [آل عمران: ١٩] وقال (١) كذا")).toBe("قال تعالى: ﴿إِنَّ الدِّينَ﴾ [آل عمران: ١٩] وقال كذا");
});

test("counts agree with their number", () => {
  expect([1, 2, 3, 10, 11, 99, 100, 223].map(countLessons)).toEqual(["درس واحد", "درسان", "٣ دروس", "١٠ دروس", "١١ درسًا", "٩٩ درسًا", "١٠٠ درس", "٢٢٣ درسًا"]);
});
