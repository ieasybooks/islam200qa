import { useRef, useState } from "react";
import { PanResponder, StyleSheet, View, type HostInstance } from "react-native";
import { useDir } from "../../components/Dir";
import { Bar } from "../../components/ui";
import { clock } from "../../lib/ar";
import type { Lesson } from "../../lib/book";
import { seek, useLesson } from "./controller";

/** How far a press moves the lesson from the keyboard or a screen reader. */
const STEP = 10;

/**
 * The lesson's place. Once it's loaded, a tap seeks there and a drag scrubs, with a knob under the
 * finger; `onScrub` hears the time being dragged to, then null. It fills from the start, the right in Arabic.
 */
export function SeekBar({ l, track, color, onScrub }: { l: Lesson; track: string; color: string; onScrub?: (t: number | null) => void }) {
  const { current, time, duration } = useLesson(l);
  const rtl = useDir() === "rtl";
  const box = useRef<HostInstance>(null);
  const edge = useRef({ left: 0, width: 0 });
  const [drag, setDrag] = useState<number | null>(null);
  const live = useRef({ duration, onScrub, rtl });
  live.current = { duration, onScrub, rtl };

  // Built once: the responder's handlers read what changes through `live`.
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const x = e.nativeEvent.pageX;
        // Where the bar is now: the page may have scrolled since it was laid out.
        box.current?.measure((_x, _y, width, _h, left) => {
          edge.current = { left, width };
          to(x);
        });
      },
      onPanResponderMove: (e) => to(e.nativeEvent.pageX),
      onPanResponderRelease: () => end(true),
      onPanResponderTerminate: () => end(false),
    }),
  ).current;

  const at = useRef<number | null>(null);
  function to(x: number) {
    const { left, width } = edge.current;
    if (!width || !Number.isFinite(x)) return;
    const f = Math.max(0, Math.min(1, (x - left) / width));
    at.current = live.current.rtl ? 1 - f : f;
    setDrag(at.current);
    live.current.onScrub?.(at.current * live.current.duration);
  }
  function end(commit: boolean) {
    if (commit && at.current !== null && live.current.duration) seek(at.current * live.current.duration);
    at.current = null;
    setDrag(null);
    live.current.onScrub?.(null);
  }

  const value = drag ?? (duration ? time / duration : 0);
  const bar = <Bar value={value} track={track} color={color} height={drag === null ? 3 : 5} />;
  if (!current) return <View style={styles.seek}>{bar}</View>;
  return (
    <View
      ref={box}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="موضع التشغيل"
      accessibilityValue={{ text: `${clock(time)} من ${clock(duration)}` }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => seek(time + (e.nativeEvent.actionName === "increment" ? STEP : -STEP))}
      hitSlop={{ top: 12, bottom: 12 }}
      style={styles.seek}
      {...pan.panHandlers}
    >
      {bar}
      <View pointerEvents="none" style={[styles.knob, { start: `${value * 100}%`, backgroundColor: color }, drag !== null && styles.knobOn]} />
    </View>
  );
}

const styles = StyleSheet.create({
  seek: { flex: 1, height: 28, justifyContent: "center" },
  knob: { position: "absolute", top: 8, width: 12, height: 12, marginStart: -6, borderRadius: 6 },
  knobOn: { top: 6, width: 16, height: 16, marginStart: -8, borderRadius: 8 },
});
