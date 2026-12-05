import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";

// Phones and wide windows lay pages out differently: tabs or a sidebar, the lesson's text under
// its video or beside it, a few sizes.
//
// Web pages are rendered ahead of time, without a window, and the browser picks them up
// (hydration) by rendering exactly what the server did. So on the web the switch is CSS: what
// differs is written for both layouts, and the page's base stylesheet (RESPONSIVE_CSS, in
// app/+html.tsx) shows one or the other from WIDE_MIN. A page shows in its layout before its
// scripts run, the browser renders the same page at every width, and resizing the window
// switches the layout without React. The apps have no CSS: they pick in JavaScript from their
// window's width, and render only what they show.


const WIDE_MIN = 960;

const web = Platform.OS === "web";

/**
 * The switch: two custom properties, each either empty, which hides the value it guards, or
 * unset, which lets it through. `var(--phone-off,P) var(--wide-off,W)` reads P below WIDE_MIN
 * and W from it, so one CSS value carries both layouts.
 */
export const RESPONSIVE_CSS = `:root { --wide-off: ; }
@media (min-width: ${WIDE_MIN}px) { :root { --wide-off: initial; --phone-off: ; } }`;

type Value = number | string;
/** Style properties whose numbers have no unit; every other number is in px. */
const UNITLESS = new Set(["flex", "flexGrow", "flexShrink", "opacity", "zIndex", "fontWeight", "aspectRatio"]);
const css = (prop: string, v: Value) => (typeof v === "number" && !UNITLESS.has(prop) ? `${v}px` : String(v));

/** On the web: one CSS value that is `phone` below WIDE_MIN and `wide` from it. */
function either(phone: Value, wide: Value, prop: string): Value {
  if (phone === wide) return phone;
  return `var(--phone-off,${css(prop, phone)}) var(--wide-off,${css(prop, wide)})`;
}

/** A style that differs between phones and wide windows, made by `responsive`. */
type Responsive<S> = { readonly phone: S; readonly wide: S; readonly both: S };

/**
 * A style for phones and one for wide windows, with the same properties. On the web the two
 * are compiled into one, switched by CSS. Call it at a module's top level: React Native Web
 * writes its style sheet into a page before rendering it, so a style compiled while rendering
 * would be missing from the first page rendered ahead of time.
 */
export function responsive<S extends object>(phone: S, wide: S): Responsive<S> {
  if (!web) return { phone, wide, both: phone };
  const p = phone as Record<string, Value>;
  const w = wide as Record<string, Value>;
  const out: Record<string, Value> = {};
  for (const prop of new Set([...Object.keys(p), ...Object.keys(w)])) {
    const [a, b] = [p[prop], w[prop]];
    if (a === undefined || b === undefined) throw new Error(`responsive: give ${prop} for phones and for wide windows`);
    if (typeof a === "object" || typeof b === "object") {
      // Transforms, shadow offsets: the same for both, or not at all.
      if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`responsive: ${prop} can't differ between layouts`);
      out[prop] = a;
    } else out[prop] = either(a, b, prop);
  }
  return { phone, wide, both: StyleSheet.create({ both: out as S }).both };
}

/** How to style for phones and wide windows here. */
type Layout = {
  /** Whether the window is wide: the apps know; on the web it's CSS's business (undefined). */
  wide: boolean | undefined;
  /** The style for this window (on the web, both, switched by CSS). */
  style: <S>(r: Responsive<S>) => S;
};

const WEB: Layout = { wide: undefined, style: (r) => r.both };
const nativeLayout = (wide: boolean): Layout => ({ wide, style: (r) => (wide ? r.wide : r.phone) });
const PHONE = nativeLayout(false);
const WIDE = nativeLayout(true);

/** How to style for this window: the apps pick by their width; the web leaves it to CSS. */
export const useLayout: () => Layout = web ? () => WEB : () => (useWindowDimensions().width >= WIDE_MIN ? WIDE : PHONE);

// A box that isn't one (display: contents): what it holds lays out as if it weren't there.
const only = web
  ? {
      phone: responsive({ display: "contents" as const }, { display: "none" as const }).both,
      wide: responsive({ display: "none" as const }, { display: "contents" as const }).both,
    }
  : null;

const subscribeNothing = () => () => {};
/** False while rendering ahead of time and while the browser hydrates; true afterwards. */
const useHydrated = () =>
  useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );

const wideQuery = () => matchMedia(`(min-width: ${WIDE_MIN}px)`);
const subscribeWide = (changed: () => void) => {
  const query = wideQuery();
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};
const wideNow = () => wideQuery().matches;
const notWide = () => false;

/**
 * What shows only on phones or only on wide windows. In a page rendered ahead of time it is
 * rendered for both and CSS hides it in the other layout, so keep it small (bars, a few
 * controls), never a page's content. A page the reader moves to afterwards is drawn in the
 * browser for its window: it renders only what shows, and the other layout when the window
 * crosses WIDE_MIN. The apps render it only where it shows.
 */
export function Only({ on, children }: { on: "phone" | "wide"; children: ReactNode }) {
  const { wide } = useLayout();
  // Whether React drew this piece in the browser rather than picked it up from the page:
  // false while it hydrates (each Suspense boundary in its turn), and kept for the piece's life.
  const hydrated = useHydrated();
  const [drawnHere] = useState(hydrated);
  if (web && drawnHere) return <OnlyHere on={on}>{children}</OnlyHere>;
  if (only) return <View style={only[on]}>{children}</View>;
  return wide === (on === "wide") ? children : null;
}

function OnlyHere({ on, children }: { on: "phone" | "wide"; children: ReactNode }) {
  const wide = useSyncExternalStore(subscribeWide, wideNow, notWide);
  // The style stays, so CSS agrees with the media query to the pixel.
  return wide === (on === "wide") ? <View style={only![on]}>{children}</View> : null;
}
