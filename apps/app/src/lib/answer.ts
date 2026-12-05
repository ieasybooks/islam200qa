// The book's answers mark verses {like this}, the references to them [like this], and footnotes (١).

export type Part = { kind: "text" | "verse" | "ref" | "note"; text: string };

const PARTS = /\{([^}]*)\}|(\[[^\]]*\])|\(([٠-٩]+)\)/g;

export function parts(paragraph: string): Part[] {
  const out: Part[] = [];
  let at = 0;
  for (const m of paragraph.matchAll(PARTS)) {
    if (m.index > at) out.push({ kind: "text", text: paragraph.slice(at, m.index) });
    if (m[1] !== undefined) out.push({ kind: "verse", text: m[1].trim() });
    else if (m[2] !== undefined) out.push({ kind: "ref", text: m[2] });
    else out.push({ kind: "note", text: m[3]! });
    at = m.index + m[0].length;
  }
  if (at < paragraph.length) out.push({ kind: "text", text: paragraph.slice(at) });
  return out;
}

/** A verse between its ornate brackets. */
export const verse = (text: string) => `\uFD3F${text}\uFD3E`;

/** A paragraph to read without its markup: verses between ﴿﴾, no footnote marks (nor the space a mark leaves before punctuation). */
export function plain(paragraph: string): string {
  return parts(paragraph)
    .map((p) => (p.kind === "verse" ? verse(p.text) : p.kind === "note" ? "" : p.text))
    .join("")
    .replace(/\s+/g, " ")
    .replace(/ (?=[؟،؛.:])/g, "")
    .trim();
}

export const cited = (paragraph: string) => parts(paragraph).flatMap((p) => (p.kind === "note" ? [p.text] : []));

export const noteNumber = (line: string) => line.match(/^\(([٠-٩]+)\)/)?.[1];
