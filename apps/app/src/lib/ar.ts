// Numbers, lengths and counts as the app writes them in Arabic.

const DIGITS = "٠١٢٣٤٥٦٧٨٩";

export const digits = (s: string) => s.replace(/\d/g, (d) => DIGITS[Number(d)]!);

/**
 * Between facts in a line ("٢٦ درسًا، ١ س ١٠ د"): the Arabic comma. A middle dot is the
 * Arabic-Indic zero's twin, so "١ · ١٠" could read as a number.
 */
export const SEP = "، ";

/** A number, with ٫ for its decimal point. */
export const ar = (v: number | string) => digits(String(v)).replace(/\./g, "٫");

export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return ar(h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`);
}

export function length(seconds: number): string {
  const total = Math.round(seconds / 60);
  if (total < 1) return `${ar(Math.max(1, Math.round(seconds)))} ث`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return `${ar(m)} د`;
  if (!m) return h === 1 ? "ساعة" : h === 2 ? "ساعتان" : `${ar(h)} س`;
  return `${ar(h)} س ${ar(m)} د`;
}

/**
 * A count of things, with Arabic's number agreement: one and two have their own words, three to
 * ten take the plural, eleven to ninety-nine the singular in the accusative, hundreds the singular.
 */
function count(n: number, forms: { one: string; two: string; few: string; many: string; hundred: string }): string {
  if (n === 1) return forms.one;
  if (n === 2) return forms.two;
  const rest = n % 100;
  if (rest >= 3 && rest <= 10) return `${ar(n)} ${forms.few}`;
  if (rest >= 11 && rest <= 99) return `${ar(n)} ${forms.many}`;
  return `${ar(n)} ${forms.hundred}`;
}

export const countLessons = (n: number) => count(n, { one: "درس واحد", two: "درسان", few: "دروس", many: "درسًا", hundred: "درس" });
export const countSeconds = (n: number) => count(n, { one: "ثانية واحدة", two: "ثانيتان", few: "ثوانٍ", many: "ثانية", hundred: "ثانية" });
export const countResults = (n: number) => count(n, { one: "نتيجة واحدة", two: "نتيجتان", few: "نتائج", many: "نتيجةً", hundred: "نتيجة" });

export function size(bytes: number): string {
  const mb = bytes / 1e6;
  if (mb >= 1000) return `${ar((mb / 1000).toFixed(1))} غ.ب`;
  return `${ar(mb >= 100 ? Math.round(mb) : mb.toFixed(1))} م.ب`;
}
