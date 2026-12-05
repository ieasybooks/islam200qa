import type { ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type ViewStyle } from "react-native";
import { font, hairline, text, usePalette, type Palette } from "../lib/theme";
import { useDir } from "./Dir";
import type { IconName } from "./icons";
import { Icon } from "./svg";

// In the apps, text with no textAlign starts where its box's direction (the Dir around it) starts.
// textAlign would get in the way: in a right-to-left box "left" and "right" swap. writingDirection
// orders Arabic, digits and Latin within a line. The web follows the page's dir instead.
const START = { rtl: { writingDirection: "rtl" }, ltr: { writingDirection: "ltr" } } as const;

/** How text runs in the apps, for what isn't Txt (a TextInput). */
export const useTextStart = () => START[useDir()];

export function Txt({ style, ...rest }: TextProps) {
  const p = usePalette();
  const start = useTextStart();
  return <Text {...rest} style={[styles.txt, { color: p.ink }, Platform.OS !== "web" && start, style]} />;
}

export function Muted({ style, ...rest }: TextProps) {
  const p = usePalette();
  return <Txt {...rest} style={[styles.muted, { color: p.ink2 }, style]} />;
}

/** A thin progress bar: `value` from 0 to 1. */
export function Bar({ value, track, color, height = 3, style }: { value: number; track?: string; color?: string; height?: number; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  return (
    <View style={[{ height, borderRadius: height, backgroundColor: track ?? p.track, overflow: "hidden" }, style]}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: "100%", borderRadius: height, backgroundColor: color ?? p.acc }} />
    </View>
  );
}

export function IconButton({
  icon,
  label,
  color,
  size = 20,
  box = 40,
  style,
  ...rest
}: { icon: IconName; label: string; color?: string; size?: number; box?: number; style?: StyleProp<ViewStyle> } & Omit<PressableProps, "style">) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      {...rest}
      style={({ pressed }) => [{ width: box, height: box, borderRadius: box / 2, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 }, style]}
    >
      <Icon name={icon} size={size} color={color ?? p.ink} />
    </Pressable>
  );
}

export function Pill({ icon, children, onPress, style, tone = "card" }: { icon?: IconName; children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; tone?: "card" | "soft" }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.pill, tone === "card" ? card(p) : { backgroundColor: p.s2 }, pressed && { opacity: 0.7 }, style]}
    >
      {icon && <Icon name={icon} size={16} color={p.ink} />}
      <Txt style={styles.pillText}>{children}</Txt>
    </Pressable>
  );
}

/** A raised surface: day cards have a hairline edge, night cards stand out by their colour alone. */
export const card = (p: Palette): ViewStyle => ({ backgroundColor: p.s1, borderWidth: hairline, borderColor: p.cardb });

const styles = StyleSheet.create({
  txt: { fontFamily: font.ui, ...text.body },
  muted: { ...text.caption },
  pill: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 40, paddingHorizontal: 16, borderRadius: 999 },
  pillText: { fontFamily: font.uiMedium, ...text.caption },
});
