import { usePathname } from "expo-router";
import { useEffect, useRef, type ReactNode } from "react";
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { goBack } from "../lib/nav";
import { responsive, useLayout } from "../lib/responsive";
import { onTabAgain } from "../lib/top";
import { font, text } from "../lib/theme";
import { Title } from "../lib/title";
import { IconButton, Muted, Txt } from "./ui";

/** The width of a page's content: the window on phones, a centred column on wide windows. */
export const column = responsive({ width: "100%" as const, maxWidth: 10000, alignSelf: "center" as const }, { width: "100%" as const, maxWidth: 760, alignSelf: "center" as const });

/** A scrolling page under the phone's status bar; its tab, tapped again, takes it back to the top. */
export function Page({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const scroll = useRef<ScrollViewInstance>(null);
  const pathname = usePathname();
  useEffect(() => onTabAgain((path) => path === pathname && scroll.current?.scrollTo({ y: 0, animated: true })), [pathname]);
  return (
    <ScrollView ref={scroll} style={styles.fill} contentContainerStyle={[{ paddingTop: insets.top }, layout.style(column), layout.style(bottom)]} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

/** A page's title, on the page and as the document's, with what it counts or an action beside it. */
export function PageTitle({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <View style={styles.head}>
      <Title page={title} />
      <Txt accessibilityRole="header" style={styles.title}>
        {title}
      </Txt>
      {typeof aside === "string" ? <Muted>{aside}</Muted> : aside}
    </View>
  );
}

/** Back, at the top of pages opened from another, with the page's actions at the other end. */
export function BackBar({ children }: { children?: ReactNode }) {
  return (
    <View style={styles.bar}>
      <IconButton icon="back" label="رجوع" onPress={goBack} />
      <View style={styles.fill} />
      {children}
    </View>
  );
}

const bottom = responsive({ paddingBottom: 24 }, { paddingBottom: 48 });

const styles = StyleSheet.create({
  fill: { flex: 1 },
  head: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  title: { fontFamily: font.uiBold, ...text.page },
  bar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingTop: 4, minHeight: 48 },
});
