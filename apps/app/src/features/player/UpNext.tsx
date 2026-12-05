import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Icon, Ring } from "../../components/svg";
import { Txt } from "../../components/ui";
import { SEP } from "../../lib/ar";
import { lesson } from "../../lib/book";
import { AUTOPLAY_SECONDS } from "../../lib/state";
import { dark, font, text } from "../../lib/theme";
import { cancelUpNext, playUpNext } from "./controller";

/** How much of the countdown is gone, 0–1, from its deadline. */
function useGone(at: number) {
  const left = () => Math.max(0, at - Date.now()) / (AUTOPLAY_SECONDS * 1000);
  const [gone, setGone] = useState(1 - left());
  useEffect(() => {
    const t = setInterval(() => setGone(1 - left()), 100);
    return () => clearInterval(t);
  }, [at]);
  return gone;
}

/** Over the video: the next lesson, a ring that plays it now, and cancel. */
export function UpNextOverlay({ next }: { next: { id: string; at: number } }) {
  const l = lesson(next.id)!;
  const gone = useGone(next.at);
  return (
    <View style={styles.over}>
      <Txt style={styles.small}>التالي{SEP}{l.label}</Txt>
      <Txt numberOfLines={2} style={styles.title}>
        {l.title}
      </Txt>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel="تشغيل التالي الآن" onPress={playUpNext} style={styles.ring}>
          <View style={StyleSheet.absoluteFill}>
            <Ring size={56} value={gone} track={dark.track} color={dark.lamp} width={2.6} />
          </View>
          <Icon name="play" size={20} color="#fff" />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={cancelUpNext} style={styles.cancel}>
          <Txt style={styles.cancelText}>إلغاء</Txt>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  over: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, backgroundColor: "rgba(10,8,6,0.9)", alignItems: "center", justifyContent: "center", paddingHorizontal: 40 },
  small: { fontFamily: font.uiMedium, ...text.caption, color: dark.lamp, textAlign: "center" },
  title: { fontFamily: font.uiMedium, ...text.body, color: "#fff", textAlign: "center", marginTop: 4, marginBottom: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 16 },
  ring: { width: 56, height: 56, alignItems: "center", justifyContent: "center" },
  cancel: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.12)" },
  cancelText: { ...text.caption, color: dark.ink2 },
});
