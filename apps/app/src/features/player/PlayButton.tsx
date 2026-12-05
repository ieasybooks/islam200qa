import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from "react-native";
import { Icon } from "../../components/svg";
import type { Lesson } from "../../lib/book";
import { toggle, useLesson } from "./controller";

/** Plays or pauses the lesson; a spinner while it loads. */
export function PlayButton({ l, color, size, style }: { l: Lesson; color: string; size: number; style: StyleProp<ViewStyle> }) {
  const { playing, loading } = useLesson(l);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={playing ? "إيقاف مؤقت" : "تشغيل"} onPress={() => toggle(l.id)} hitSlop={8} style={style}>
      {loading && !playing ? <ActivityIndicator color={color} /> : <Icon name={playing ? "pause" : "play"} size={size} color={color} />}
    </Pressable>
  );
}
