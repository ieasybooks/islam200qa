// The prototype's icons (design/islam200qa-app.html), drawn on a 24 grid: stroked at 1.8 unless
// `fill`. Directional icons are drawn left to right and mirrored in Arabic.
export type El =
  | { t: "path"; d: string; fill?: boolean }
  | { t: "rect"; x: number; y: number; w: number; h: number; rx: number; fill?: boolean }
  | { t: "circle"; cx: number; cy: number; r: number; fill?: boolean };

const path = (d: string, fill?: boolean): El => ({ t: "path", d, fill });
const rect = (x: number, y: number, w: number, h: number, rx: number, fill?: boolean): El => ({ t: "rect", x, y, w, h, rx, fill });
const circle = (cx: number, cy: number, r: number, fill?: boolean): El => ({ t: "circle", cx, cy, r, fill });

export const ICONS = {
  play: { fill: true, els: [path("M7.5 4.8v14.4a.8.8 0 0 0 1.2.7l11.2-7.2a.8.8 0 0 0 0-1.4L8.7 4.1a.8.8 0 0 0-1.2.7z")] },
  pause: { fill: true, els: [rect(6, 4.5, 4.2, 15, 1.2), rect(13.8, 4.5, 4.2, 15, 1.2)] },
  skipf: { fill: true, els: [path("M5 5.6v12.8a.7.7 0 0 0 1.1.6l9.6-6.4a.7.7 0 0 0 0-1.2L6.1 5a.7.7 0 0 0-1.1.6z"), rect(17, 5, 2.6, 14, 1)] },
  video: { els: [rect(3, 5, 18, 14, 3), path("M10.2 9.3v5.4l4.6-2.7z", true)] },
  head: { els: [path("M4 16v-4a8 8 0 0 1 16 0v4"), path("M4 15.5h2.6a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM20 15.5h-2.6a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1H19a1 1 0 0 0 1-1z")] },
  dl: { els: [path("M12 4v11M7 10.5l5 5 5-5M5 20h14")] },
  dld: { els: [circle(12, 12, 9), path("M8 12.3l2.7 2.7L16 9.6")] },
  bm: { els: [path("M7 4h10v16l-5-4-5 4z")] },
  bmf: { els: [path("M7 4h10v16l-5-4-5 4z", true)] },
  share: { els: [path("M12 15V4M8 8l4-4 4 4M5 13v6h14v-6")] },
  back: { els: [path("M15 5l-7 7 7 7")] },
  chev: { els: [path("M10 6l6 6-6 6")] },
  check: { els: [path("M5 12.5l4.5 4.5L19 7.5")] },
  list: { els: [rect(3.5, 4.5, 17, 15, 3), path("M10 9.3v5.4l4.6-2.7z", true)] },
  set: { els: [path("M4 7h9M17 7h3M4 17h3M11 17h9"), circle(15, 7, 2), circle(9, 17, 2)] },
  search: { els: [circle(11, 11, 6.5), path("M16 16l4 4")] },
  full: { els: [path("M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5")] },
  pip: { els: [rect(3, 5, 18, 14, 2.5), rect(12, 11.5, 6.5, 5, 1, true)] },
  x: { els: [path("M6 6l12 12M18 6L6 18")] },
  trash: { els: [path("M5 7h14M10 7V5h4v2M7 7l1 12.5h8L17 7")] },
  info: { els: [circle(12, 12, 8.5), path("M12 11v5.5M12 7.8v.1")] },
  mail: { els: [rect(3.5, 5.5, 17, 13, 2.5), path("M4.5 7l7.5 6 7.5-6")] },
  shield: { els: [path("M12 3.5l7 3v5c0 4.6-3 7.8-7 9-4-1.2-7-4.4-7-9v-5z")] },
  doc: { els: [path("M7 3.5h7l4 4V20.5H7z"), path("M14 3.5v4h4M10 12h5M10 15.5h5")] },
} satisfies Record<string, { fill?: boolean; els: El[] }>;

export type IconName = keyof typeof ICONS;

/** Watching or listening, and the video or audio download. */
export const KIND_ICON = { watch: "video", listen: "head", video: "video", audio: "head" } as const satisfies Record<string, IconName>;

/** Icons that point along the reading direction. Media controls keep their direction in Arabic too. */
export const DIRECTIONAL = new Set<IconName>(["back", "chev"]);

export type IconProps = { name: IconName; size?: number; color: string; stroke?: number };
export type MarkProps = { height: number; color: string };
/** `value` from 0 to 1. */
export type RingProps = { size?: number; value: number; track: string; color: string; width?: number };

/** The brand mark: a lamp in a niche. */
export const MARK = {
  viewBox: "262 40 558 1000",
  width: (height: number) => (height * 558) / 1000,
  fills: [
    "M588.9,60.8 A75.5,75.5 0 1 0 588.9,206.2 A74.6,74.6 0 0 1 588.9,60.8 Z",
    "M390,712 L390,600 A150,150 0 0 1 690,600 L690,622 L595,670 L595,600 A55,55 0 0 0 485,600 L485,660 L601,734 L601,858 L503,858 L503,782 Z",
    "M541,880 L616,955 L541,1030 L466,955 Z",
  ],
  stroke: "M395,891 L300,891 L300,565 C300,470 340,410 400,365 C455,325 515,312 541,269 C567,312 627,325 682,365 C742,410 782,470 782,565 L782,891 L687,891",
};

/** A progress ring on a 100 grid: its radius, stroke, and the dash that draws `value` (0–1) of it. */
export function ring(width: number, value: number) {
  const r = 50 - width * 2;
  const c = 2 * Math.PI * r;
  return { r, stroke: width * 3.4, dash: value > 0 ? `${c * value} ${c}` : null };
}
