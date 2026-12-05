import { Link, usePathname } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "../../components/svg";
import { Txt } from "../../components/ui";
import { Only } from "../../lib/responsive";
import { bookPath, lessonPath } from "../../lib/site";
import { font, hairline, text, usePalette } from "../../lib/theme";
import { scrollToTop } from "../../lib/top";
import { usePlayer } from "../player/controller";
import { MiniPlayer } from "../player/MiniPlayer";
import { TABS } from "./tabs";

/** The bottom of every page on phones: the lesson playing, then the tabs on the tabs' pages and the chapters', which are the book's. */
export function Dock() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const at = bookPath(pathname);
  const tab = TABS.find((t) => t.path === pathname) ?? (at && "chapter" in at ? TABS[0] : undefined);
  // With neither tabs nor the lesson playing, the page itself runs to the screen's bottom edge.
  const playing = usePlayer((s) => s.id);
  const mini = !!playing && pathname !== lessonPath(playing);
  return (
    <Only on="phone">
      <View style={{ backgroundColor: p.bg, paddingBottom: !tab && mini ? insets.bottom : 0 }}>
        <MiniPlayer />
        {tab && (
          <View accessibilityRole="tablist" style={[styles.bar, { borderTopColor: p.line, paddingBottom: Math.max(insets.bottom, 8) }]}>
            {TABS.map((t) => {
              const on = t === tab;
              const color = on ? p.acc : p.ink2;
              return (
                <Link key={t.path} href={t.path as never} asChild>
                  <Pressable accessibilityRole="tab" aria-selected={on} style={styles.tab} onPress={pathname === t.path ? () => scrollToTop(t.path) : undefined}>
                    <Icon name={t.icon} size={24} color={color} />
                    <Txt style={[styles.label, { color }]}>{t.title}</Txt>
                  </Pressable>
                </Link>
              );
            })}
          </View>
        )}
      </View>
    </Only>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", borderTopWidth: hairline, paddingTop: 8 },
  tab: { flex: 1, alignItems: "center", gap: 4, minHeight: 48 },
  label: { fontFamily: font.uiMedium, ...text.tiny, textAlign: "center" },
});
