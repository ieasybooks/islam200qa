import { AccessibilityInfo, Easing, Platform } from "react-native";

/** The one curve things move on: quick to start, gentle to settle. */
export const EASE = Easing.bezier(0.2, 0, 0, 1);

// Whether the reader asked their phone or browser for less motion: things then fade in place
// rather than slide.
let reduce = false;
if (Platform.OS !== "web" || typeof window !== "undefined") {
  void AccessibilityInfo.isReduceMotionEnabled()
    .then((v) => {
      reduce = v;
    })
    .catch(() => {});
  AccessibilityInfo.addEventListener("reduceMotionChanged", (v) => {
    reduce = v;
  });
}

export const reduceMotion = () => reduce;
