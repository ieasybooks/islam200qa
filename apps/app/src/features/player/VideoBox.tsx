import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState } from "react";
import { Animated, Platform, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Poster } from "../../components/Poster";
import { Icon } from "../../components/svg";
import { Txt } from "../../components/ui";
import { ar, clock } from "../../lib/ar";
import type { Lesson } from "../../lib/book";
import { EASE } from "../../lib/motion";
import { goBack } from "../../lib/nav";
import { Only, useLayout } from "../../lib/responsive";
import { dark, font, text } from "../../lib/theme";
import { cycleRate, PLAY_ERROR, toggle, useLesson, usePlayer } from "./controller";
import { PlayButton } from "./PlayButton";
import { SeekBar } from "./SeekBar";
import type { SurfaceHandle } from "./types";
import { UpNextOverlay } from "./UpNext";
import { VideoSurface } from "./VideoSurface";

const web = Platform.OS === "web";
/** How long the controls stay over a playing lesson after the last touch or mouse move. */
const HIDE_AFTER = 3000;

/**
 * The lesson's player, the same box in both modes so switching moves nothing. In Watch: its poster
 * until it's the one loaded, the controls over it. While it plays the controls fade away; a tap
 * brings them back, and a tap with them showing hides them in the apps or pauses on the website, as
 * a click does in a browser's player. In Listen: the poster blurred and dimmed, not a still that
 * looks like a stalled video, with the controls kept up.
 */
export function VideoBox({ l, listen }: { l: Lesson; listen: boolean }) {
  const { current, playing, error, upNext, time, duration } = useLesson(l);
  const rate = usePlayer((s) => s.rate);
  const surface = useRef<SurfaceHandle>(null);
  const [shown, setShown] = useState(true);
  // Bumped to keep the controls up a while longer.
  const [poke, setPoke] = useState(0);
  const [scrub, setScrub] = useState<number | null>(null);
  // The poster stays over the picture until the player has drawn this lesson (or, should it not
  // say so, until the lesson is playing), not a black box while it loads.
  const [drawn, setDrawn] = useState(false);
  // Back to Watch, the video loads again.
  useEffect(() => {
    if (listen) setDrawn(false);
  }, [listen]);
  const cover = listen || !current || (!drawn && !(playing && time > 0.5));
  const wake = () => {
    setShown(true);
    setPoke((n) => n + 1);
  };

  // Up next covers the video with its own buttons.
  const controls = !upNext && (listen || shown || !playing || scrub !== null);
  useEffect(() => {
    if (!controls || !playing || scrub !== null) return;
    const t = setTimeout(() => setShown(false), HIDE_AFTER);
    return () => clearTimeout(t);
  }, [controls, playing, scrub, poke]);

  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.timing(fade, { toValue: controls ? 1 : 0, duration: controls ? 150 : 250, easing: EASE, useNativeDriver: !web }).start();
  }, [controls, fade]);

  // A phone turned on its side: the video takes most of the screen, letterboxed, with its controls
  // and the text below still in reach; a playing lesson goes full screen, as video apps do.
  const window = useWindowDimensions();
  const sideways = useLayout().wide === false && window.width > window.height;
  const fit = sideways ? { maxHeight: Math.round(window.height * 0.7) } : null;
  useEffect(() => {
    if (sideways && current && playing) surface.current?.fullscreen();
    // On turning only, not again while it plays on its side.
  }, [sideways]);

  const tap = () => {
    if (!current || !playing || listen) return toggle(l.id);
    if (!controls) return wake();
    if (web) return toggle(l.id);
    setShown(false);
  };

  const box = (
    <View style={[styles.video, fit, web && styles.webFit]} {...(web ? { onMouseMove: wake } : null)}>
      {current && !listen && <VideoSurface ref={surface} onFirstFrame={() => setDrawn(true)} />}
      {cover && <Poster id={l.id} blur={listen ? 24 : 0} style={listen ? styles.blurred : StyleSheet.absoluteFill} />}
      {listen && <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim]} />}
      <Pressable accessibilityLabel={playing ? "إيقاف مؤقت" : "تشغيل"} style={StyleSheet.absoluteFill} onPress={tap} />
      <Animated.View pointerEvents={controls ? "box-none" : "none"} style={[StyleSheet.absoluteFill, { opacity: fade }]}>
          <LinearGradient pointerEvents="none" colors={["rgba(0,0,0,0.35)", "rgba(0,0,0,0)", "rgba(0,0,0,0)", "rgba(0,0,0,0.6)"]} locations={[0, 0.25, 0.6, 1]} style={StyleSheet.absoluteFill} />
          <Only on="phone">
            <Pressable accessibilityRole="button" accessibilityLabel="رجوع" onPress={goBack} hitSlop={4} style={[styles.round, styles.back]}>
              <Icon name="back" size={20} color="#fff" />
            </Pressable>
          </Only>
          {current && !listen && (
            <Pressable accessibilityRole="button" accessibilityLabel="صورة داخل صورة" onPress={() => surface.current?.pip()} hitSlop={4} style={[styles.round, styles.pip]}>
              <Icon name="pip" size={20} color="#fff" />
            </Pressable>
          )}
          <PlayButton l={l} color="#fff" size={24} style={styles.big} />
          <View style={styles.bar}>
            <Txt style={styles.time}>
              {clock(scrub ?? time)} / {clock(duration)}
            </Txt>
            <SeekBar l={l} track={dark.track} color={dark.lamp} onScrub={setScrub} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="سرعة التشغيل"
              onPress={() => {
                cycleRate();
                wake();
              }}
              hitSlop={12}
              style={styles.rate}
            >
              <Txt style={styles.rateText}>{`${ar(rate)}×`}</Txt>
            </Pressable>
            {current && !listen && (
              <Pressable accessibilityRole="button" accessibilityLabel="ملء الشاشة" onPress={() => surface.current?.fullscreen()} hitSlop={12}>
                <Icon name="full" size={20} color="#fff" />
              </Pressable>
            )}
          </View>
      </Animated.View>
      {error && !upNext && (
        <View style={styles.err} pointerEvents="none">
          <Txt style={styles.errText}>{PLAY_ERROR}</Txt>
        </View>
      )}
      {upNext && <UpNextOverlay next={upNext} />}
    </View>
  );
  // Sideways, the letterboxed video sits in the middle of a black band.
  return sideways ? <View style={styles.band}>{box}</View> : box;
}

const styles = StyleSheet.create({
  video: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#000", overflow: "hidden" },
  // The website's phones turned sideways: the same, by the window's height.
  webFit: { maxHeight: "70vh" as never },
  band: { backgroundColor: "#000", alignItems: "center" },
  round: { position: "absolute", top: 12, width: 40, height: 40, borderRadius: 18, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" },
  back: { start: 12 },
  pip: { end: 12 },
  // Listen: blurred past its edges, which soften.
  blurred: { position: "absolute", top: "-8%", bottom: "-8%", left: "-8%", right: "-8%" },
  dim: { backgroundColor: "rgba(0,0,0,0.35)" },
  big: { position: "absolute", top: "50%", left: "50%", marginTop: -28, marginLeft: -28, width: 56, height: 56, borderRadius: 28, backgroundColor: "rgba(14,10,8,0.55)", alignItems: "center", justifyContent: "center" },
  bar: { position: "absolute", start: 12, end: 12, bottom: 8, flexDirection: "row", alignItems: "center", gap: 12 },
  time: { fontFamily: font.uiMedium, ...text.tiny, color: "#fff" },
  rate: { borderWidth: 1, borderColor: "rgba(255,255,255,0.55)", borderRadius: 4, paddingHorizontal: 4 },
  rateText: { fontFamily: font.uiMedium, ...text.tiny, color: "#fff", textAlign: "center" },
  err: { position: "absolute", start: 0, end: 0, top: 0, paddingTop: 56, paddingHorizontal: 24, alignItems: "center" },
  errText: { ...text.caption, color: "#fff", textAlign: "center", backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 },
});
