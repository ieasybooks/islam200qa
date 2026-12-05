import { Platform } from "react-native";
import { Tabs } from "expo-router/tabs";
import { usePalette } from "../../lib/theme";

// The tab bar is the Dock's (app/_layout.tsx), with the lesson playing above it. Expo Router shows
// only the screens a layout declares.
export default function TabsLayout() {
  const p = usePalette();
  return (
    <Tabs tabBar={() => null} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: p.bg }, freezeOnBlur: Platform.OS !== "web" }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="saved" />
      <Tabs.Screen name="downloads" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
