import { useFonts } from "expo-font";
import { LocaleProvider, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { Dir } from "../components/Dir";
import { Dock } from "../features/nav/Dock";
import { Sidebar } from "../features/nav/Sidebar";
import { scanDownloads } from "../lib/downloads";
import { Only } from "../lib/responsive";
import { loadState } from "../lib/state";
import { FONT_FILES, usePalette } from "../lib/theme";

// An app opened on a lesson (a shared link) keeps the tabs underneath, so back leads home. The
// website opens each address as its own page.
export const unstable_settings = Platform.OS === "web" ? {} : { anchor: "(tabs)" };

// In the apps, the pages under the one in front stop drawing until they're back in front (the
// lesson's clock and saved places change often). The website keeps them live: its one <video>
// moves between pages as they come to the front.
const native = Platform.OS !== "web";

export default function RootLayout() {
  const [loaded] = useFonts(FONT_FILES);
  useEffect(() => {
    void loadState();
    scanDownloads();
  }, []);
  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <Screens />
    </SafeAreaProvider>
  );
}

function Screens() {
  const p = usePalette();
  // iPhones go back with a sideways swipe anywhere on a page. On a lesson the seek bar drags
  // sideways too, so there a swipe that starts over the video or the audio card isn't one; the
  // screen's edge and the text below still go back.
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const lessonSwipe = { top: insets.top + Math.round((width * 9) / 16) + 16 };
  return (
    <Dir dir="rtl" lang="ar" style={[styles.fill, { backgroundColor: p.bg }]}>
      <StatusBar style="auto" />
      <View style={styles.row}>
        <Only on="wide">
          <Sidebar />
        </Only>
        <View style={styles.fill}>
          {/* Pages slide in from the left and swipe back from the right edge, as Arabic reads. */}
          <LocaleProvider direction="rtl">
            <Stack
              screenOptions={({ route }) => ({
                headerShown: false,
                contentStyle: { backgroundColor: p.bg },
                freezeOnBlur: native,
                ...(route.name === "[id]" ? { gestureResponseDistance: lessonSwipe } : null),
              })}
            />
          </LocaleProvider>
          <Dock />
        </View>
      </View>
    </Dir>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flex: 1, flexDirection: "row" },
});
