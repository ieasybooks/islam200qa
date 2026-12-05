import { AmiriQuran_400Regular } from "@expo-google-fonts/amiri-quran/400Regular";
import { IBMPlexSansArabic_400Regular } from "@expo-google-fonts/ibm-plex-sans-arabic/400Regular";
import { IBMPlexSansArabic_500Medium } from "@expo-google-fonts/ibm-plex-sans-arabic/500Medium";
import { IBMPlexSansArabic_600SemiBold } from "@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold";
import { NotoNaskhArabic_400Regular } from "@expo-google-fonts/noto-naskh-arabic/400Regular";
import { Platform, StyleSheet, useColorScheme } from "react-native";
import { day, night, type Palette } from "./palette";

// The app follows the phone: night (a dark room lit by a lamp) or day (plaster and walnut).
//
// On the web the colours are CSS custom properties (app/+html.tsx defines both themes and picks
// one with prefers-color-scheme), so pages rendered ahead of time show in the reader's theme
// before any script runs. The apps read the phone's scheme and use the colours themselves.

export { day, night, type Palette };

/** What stays dark in both themes: the video, posters, the continue card. */
export const dark = {
  lamp: night.acc,
  onLamp: night.onAcc,
  ink: night.ink,
  ink2: "#D9D0C5",
  ink3: "#BFB4A7",
  card: "#2A2420",
  track: "rgba(255,255,255,0.3)",
};

/** A thin line: React Native Web's hairlineWidth is already a whole pixel. */
export const hairline = Platform.OS === "web" ? 1 : StyleSheet.hairlineWidth * 2;

/**
 * The type scale. Arabic reads smaller than Latin and needs room for its dots and marks: nothing
 * under 13, body lines at 1.6.
 */
export const text = {
  tiny: { fontSize: 13, lineHeight: 18 },
  caption: { fontSize: 13, lineHeight: 20 },
  body: { fontSize: 15, lineHeight: 24 },
  lead: { fontSize: 17, lineHeight: 28 },
  title: { fontSize: 20, lineHeight: 32 },
  page: { fontSize: 26, lineHeight: 36 },
} as const;

const web = Platform.OS === "web";
const cssVar = (k: string) => `var(--${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)})`;
const WEB = Object.fromEntries(Object.keys(night).map((k) => [k, cssVar(k)])) as Palette;

/** Both themes as CSS, for app/+html.tsx. */
export function paletteCss(): string {
  const decl = (p: Palette) =>
    Object.entries(p)
      .map(([k, v]) => `${cssVar(k).slice(4, -1)}:${v}`)
      .join(";");
  return `:root{${decl(day)};color-scheme:light}
@media (prefers-color-scheme: dark){:root{${decl(night)};color-scheme:dark}}`;
}

export function usePalette(): Palette {
  const scheme = useColorScheme();
  if (web) return WEB;
  return scheme === "dark" ? night : day;
}

/** The typefaces app/_layout.tsx loads: Plex for the interface, Naskh for answers, Amiri Quran for verses. */
export const FONT_FILES = { IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, NotoNaskhArabic_400Regular, AmiriQuran_400Regular };

export const font = {
  ui: "IBMPlexSansArabic_400Regular",
  uiMedium: "IBMPlexSansArabic_500Medium",
  uiBold: "IBMPlexSansArabic_600SemiBold",
  naskh: "NotoNaskhArabic_400Regular",
  quran: "AmiriQuran_400Regular",
} satisfies Record<string, keyof typeof FONT_FILES>;
