import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Modal, PanResponder, Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EASE, reduceMotion } from "../lib/motion";
import { usePalette } from "../lib/theme";

const native = Platform.OS !== "web";


/**
 * A sheet that rises from the bottom over a dimmed page. It goes back down on a tap outside it,
 * Android's back, a drag down, or `close` (which its content is handed), and then calls onClose.
 */
export function Sheet({ onClose, children }: { onClose: () => void; children: (close: () => void) => ReactNode }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  // Below the window until the sheet's height is known.
  const y = useRef(new Animated.Value(2000)).current;
  const dim = useRef(new Animated.Value(0)).current;
  const live = useRef({ height, onClose });
  live.current = { height, onClose };

  // Rises once, when it's first measured; its height may change after.
  const risen = useRef(false);
  useEffect(() => {
    if (!height || risen.current) return;
    risen.current = true;
    // With less motion asked for, it's in place at once and only the page dims.
    y.setValue(reduceMotion() ? 0 : height);
    Animated.parallel([
      Animated.timing(y, { toValue: 0, duration: 280, easing: EASE, useNativeDriver: native }),
      Animated.timing(dim, { toValue: 1, duration: 200, easing: EASE, useNativeDriver: native }),
    ]).start();
  }, [height, y, dim]);

  const closing = useRef(false);
  const close = useRef(() => {
    if (closing.current) return;
    closing.current = true;
    Animated.parallel([
      Animated.timing(y, { toValue: reduceMotion() ? 0 : live.current.height || 600, duration: 200, easing: EASE, useNativeDriver: native }),
      Animated.timing(dim, { toValue: 0, duration: 200, easing: EASE, useNativeDriver: native }),
    ]).start(() => live.current.onClose());
  }).current;

  // The sheet takes a touch that nothing in it wants, and a drag from what does (an option): on
  // Android a touch nothing took at its start never reports its moves.
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_e, g) => y.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_e, g) => {
        if (g.dy > live.current.height * 0.3 || g.vy > 0.8) close();
        else Animated.spring(y, { toValue: 0, bounciness: 0, useNativeDriver: native }).start();
      },
      onPanResponderTerminate: () => Animated.spring(y, { toValue: 0, bounciness: 0, useNativeDriver: native }).start(),
    }),
  ).current;

  return (
    <Modal visible transparent animationType="none" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: p.scrim, opacity: dim }]}>
        <Pressable accessibilityLabel="إغلاق" style={StyleSheet.absoluteFill} onPress={close} />
      </Animated.View>
      <View style={styles.bottom} pointerEvents="box-none">
        <Animated.View
          onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
          style={[styles.sheet, { backgroundColor: p.s1, paddingBottom: insets.bottom + 16, transform: [{ translateY: y }] }, reduceMotion() && { opacity: dim }]}
          {...pan.panHandlers}
        >
          <View style={[styles.handle, { backgroundColor: p.track }]} />
          {children(close)}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bottom: { flex: 1, justifyContent: "flex-end", alignItems: "center" },
  sheet: { width: "100%", maxWidth: 560, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 8, paddingHorizontal: 16 },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 16 },
});
