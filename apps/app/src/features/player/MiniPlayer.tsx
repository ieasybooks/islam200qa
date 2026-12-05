import { router, usePathname } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { KIND_ICON } from "../../components/icons";
import { Poster } from "../../components/Poster";
import { Icon } from "../../components/svg";
import { Bar, card, Muted, Txt } from "../../components/ui";
import { heading, lesson } from "../../lib/book";
import { lessonPath } from "../../lib/site";
import { useSaved } from "../../lib/state";
import { font, text, usePalette } from "../../lib/theme";
import { usePlayer } from "./controller";
import { PlayButton } from "./PlayButton";

/** The lesson playing, everywhere but its own page. */
export function MiniPlayer({ flat }: { flat?: boolean }) {
  const p = usePalette();
  const id = usePlayer((s) => s.id);
  const progress = usePlayer((s) => (s.duration ? s.time / s.duration : 0));
  const mode = useSaved((s) => s.mode);
  const pathname = usePathname();
  const l = id ? lesson(id) : undefined;
  if (!l || pathname === lessonPath(l.id)) return null;
  return (
    // The lesson opens from the card; play sits beside it, not inside it (a button can't hold one).
    <View style={[styles.mini, card(p), flat ? styles.flat : styles.float]}>
      <Pressable accessibilityRole="button" accessibilityLabel={heading(l)} onPress={() => router.navigate(lessonPath(l.id))} style={({ pressed }) => [styles.open, pressed && { opacity: 0.7 }]}>
        <Poster id={l.id} style={styles.thumb} />
        <View style={styles.meta}>
          <Txt numberOfLines={1} style={styles.title}>
            {l.title}
          </Txt>
          <View style={styles.sub}>
            <Icon name={KIND_ICON[mode]} size={14} color={p.ink2} />
            <Muted>{l.label}</Muted>
          </View>
        </View>
      </Pressable>
      <PlayButton l={l} color={p.ink} size={20} style={styles.pp} />
      <Bar value={progress} height={2} style={styles.progress} />
    </View>
  );
}

const styles = StyleSheet.create({
  mini: { flexDirection: "row", alignItems: "center", gap: 4, padding: 8, borderRadius: 16, overflow: "hidden" },
  open: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 12 },
  float: { marginHorizontal: 8, marginBottom: 8, boxShadow: "0 8px 24px rgba(0,0,0,0.14)" },
  flat: { marginBottom: 8 },
  thumb: { width: 64, aspectRatio: 16 / 9, borderRadius: 8 },
  meta: { flex: 1, minWidth: 0 },
  title: { fontFamily: font.uiMedium, ...text.caption },
  sub: { flexDirection: "row", alignItems: "center", gap: 4 },
  pp: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  progress: { position: "absolute", start: 0, end: 0, bottom: 0, borderRadius: 0 },
});
