// The two palettes, apart from React Native so scripts can read them too (scripts/app-icons.ts).

export type Palette = {
  bg: string;
  s1: string;
  s2: string;
  line: string;
  ink: string;
  ink2: string;
  acc: string;
  onAcc: string;
  /** Verses. */
  q: string;
  track: string;
  /** A selected choice, a step up from s2. */
  raised: string;
  scrim: string;
  /** Search matches. */
  hl: string;
  /** Cards' edges: night cards stand out by their colour alone. */
  cardb: string;
  /** A switch's track when on, under a thumb in the accent (Android, the website). */
  accSoft: string;
};

export const night: Palette = {
  bg: "#131110",
  s1: "#1D1A17",
  s2: "#28231F",
  line: "#2E2824",
  ink: "#F0E9DF",
  ink2: "#A2978B",
  acc: "#D5AC75",
  onAcc: "#1A120A",
  q: "#E3C08E",
  track: "rgba(255,255,255,0.14)",
  raised: "#3A332D",
  scrim: "rgba(0,0,0,0.62)",
  hl: "rgba(213,172,117,0.3)",
  cardb: "transparent",
  accSoft: "rgba(213,172,117,0.45)",
};

export const day: Palette = {
  bg: "#F4F3F0",
  s1: "#FFFFFF",
  s2: "#EFEDE9",
  line: "#E3DFD8",
  ink: "#1B1714",
  ink2: "#6B635B",
  acc: "#6B4219",
  onAcc: "#FFFFFF",
  q: "#6B4219",
  track: "rgba(27,23,20,0.11)",
  raised: "#FFFFFF",
  scrim: "rgba(24,18,12,0.42)",
  hl: "rgba(107,66,25,0.16)",
  cardb: "#E6E2DB",
  accSoft: "rgba(107,66,25,0.35)",
};
