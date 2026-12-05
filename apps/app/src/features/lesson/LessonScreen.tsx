import { Link, router, usePathname } from "expo-router";
import { useEffect, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { KIND_ICON } from "../../components/icons";
import { Poster } from "../../components/Poster";
import { Icon } from "../../components/svg";
import { card, IconButton, Muted, Txt } from "../../components/ui";
import { countLessons, SEP } from "../../lib/ar";
import { answerText, crumb, heading, nextOf, place, siblings, type Lesson } from "../../lib/book";
import { Title } from "../../lib/title";
import { Only, responsive, useLayout } from "../../lib/responsive";
import { useShare } from "../../lib/share";
import { lessonPath, SITE } from "../../lib/site";
import { toggleSaved, useIsSaved, useSaved, type Mode } from "../../lib/state";
import { font, text, usePalette } from "../../lib/theme";
import { LessonRow } from "../book/LessonRow";
import { DownloadButton } from "../downloads/DownloadButton";
import { switchMode, usePlayer } from "../player/controller";
import { useLessonKeys } from "../player/keys";
import { VideoBox } from "../player/VideoBox";
import { Notes, Paragraph } from "./Answer";

export function LessonScreen({ l }: { l: Lesson }) {
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const listen = useSaved((s) => s.mode) === "listen";
  const id = usePlayer((s) => s.id);
  const here = usePathname() === lessonPath(l.id);
  useLessonKeys(l.id);

  // When this lesson ends into the next while its page shows, the page follows it.
  const was = useRef(id);
  useEffect(() => {
    if (here && was.current === l.id && id && id !== l.id) router.replace(lessonPath(id));
    was.current = id;
  }, [id, l.id, here]);

  // Phones have the player under a black status bar, its edge; elsewhere the page starts under it.
  const blackBar = layout.wide === false;
  return (
    <View style={[styles.fill, { paddingTop: blackBar ? 0 : insets.top }]}>
      <Title page={heading(l)} description={answerText(l).slice(0, 180)} />
      {blackBar && (
        <>
          <StatusBar style="light" />
          <View style={{ height: insets.top, backgroundColor: "#000" }} />
        </>
      )}
      <View style={[styles.fill, layout.style(split)]}>
        <ScrollView style={layout.style(colA)} contentContainerStyle={layout.style(colAIn)} scrollEnabled={layout.wide !== false}>
          <View style={layout.style(videoFrame)}>
            <VideoBox l={l} listen={listen} />
          </View>
          <ActionBar l={l} listen={listen} />
          <Only on="wide">
            <Siblings l={l} />
          </Only>
        </ScrollView>
        <ScrollView style={[styles.fill, layout.style(colB)]} contentContainerStyle={layout.style(colBIn)}>
          <LessonText l={l} />
        </ScrollView>
      </View>
    </View>
  );
}

function ActionBar({ l, listen }: { l: Lesson; listen: boolean }) {
  const p = usePalette();
  const saved = useIsSaved(l.id);
  const [share, copied] = useShare();
  const seg = (m: Mode, label: string) => {
    const on = (m === "listen") === listen;
    return (
      <Pressable accessibilityRole="button" aria-pressed={on} onPress={() => switchMode(m)} style={[styles.segBtn, on && { backgroundColor: p.raised }]}>
        <Icon name={KIND_ICON[m]} size={16} color={on ? p.ink : p.ink2} />
        <Txt style={[styles.segText, { color: on ? p.ink : p.ink2 }]}>{label}</Txt>
      </Pressable>
    );
  };
  return (
    <View style={styles.bar}>
      <View style={[styles.seg, { backgroundColor: p.s2 }]}>
        {seg("watch", "مشاهدة")}
        {seg("listen", "استماع")}
      </View>
      <View style={styles.fill} />
      {copied && <Muted>نُسخ الرابط</Muted>}
      <IconButton icon={saved ? "bmf" : "bm"} label={saved ? "إزالة من المحفوظات" : "حفظ"} color={saved ? p.acc : p.ink2} onPress={() => toggleSaved(l.id)} />
      <DownloadButton ids={[l.id]} heading={heading(l)} />
      <IconButton icon="share" label="مشاركة" color={p.ink2} onPress={() => void share(heading(l), `${SITE}${lessonPath(l.id)}`)} />
    </View>
  );
}

function LessonText({ l }: { l: Lesson }) {
  const p = usePalette();
  // The text runs under the phone's home indicator, and ends clear of it.
  const bottom = useSafeAreaInsets().bottom;
  const next = nextOf(l.id);
  return (
    <View style={styles.text}>
      {crumb(l) && <Muted style={styles.crumb}>{crumb(l)}</Muted>}
      <Muted style={styles.label}>{l.label}</Muted>
      <Txt accessibilityRole="header" style={styles.q}>
        {/* A verse the question quotes is set as the answer's verses are. */}
        {l.title.split(VERSE).map((t, i) =>
          i % 2 ? (
            <Text key={i} style={[styles.qVerse, { color: p.q }]}>
              {t}
            </Text>
          ) : (
            t
          ),
        )}
      </Txt>
      {l.a.map((para, i) => (
        <Paragraph key={i} text={para} />
      ))}
      <Notes notes={l.notes} />
      {next && (
        <Link href={lessonPath(next.id) as never} replace asChild>
          {/* Link's child takes one style object, not a list. */}
          <Pressable style={StyleSheet.flatten([styles.next, card(p)])}>
          <Poster id={next.id} style={styles.nextPoster} />
          <View style={styles.fill}>
            <Muted>الدرس التالي{SEP}{next.label}</Muted>
            <Txt numberOfLines={2} style={styles.nextTitle}>
              {next.title}
            </Txt>
          </View>
          <Icon name="chev" size={20} color={p.ink2} />
          </Pressable>
        </Link>
      )}
      <View style={{ height: bottom }} />
    </View>
  );
}

const VERSE = /(\uFD3F[^\uFD3E]*\uFD3E)/;

function Siblings({ l }: { l: Lesson }) {
  const group = siblings(l);
  if (group.length < 2) return null;
  return (
    <View style={styles.sib}>
      <View style={styles.sibHead}>
        <Txt style={styles.sibTitle}>{place(l)}</Txt>
        <Muted>{countLessons(group.length)}</Muted>
      </View>
      {group.map((x) => (
        <LessonRow key={x.id} l={x} here={x.id === l.id} />
      ))}
    </View>
  );
}

const split = responsive({ flexDirection: "column" as const, gap: 0, paddingStart: 0, paddingEnd: 0, paddingTop: 0 }, { flexDirection: "row" as const, gap: 32, paddingStart: 24, paddingEnd: 24, paddingTop: 24 });
const colA = responsive({ flexGrow: 0, flexShrink: 0, flexBasis: "auto" as const }, { flexGrow: 1.55, flexShrink: 1, flexBasis: 0 });
const colAIn = responsive({ paddingBottom: 0 }, { paddingBottom: 24 });
// The answer keeps a readable measure on a laptop's window; the video gives way.
const colB = responsive({ minWidth: 0 }, { minWidth: 420 });
const colBIn = responsive({ paddingBottom: 32 }, { paddingBottom: 48 });
const corners = (r: number) => ({ borderTopLeftRadius: r, borderTopRightRadius: r, borderBottomLeftRadius: r, borderBottomRightRadius: r, overflow: "hidden" as const });
const videoFrame = responsive(corners(0), corners(16));

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  bar: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 8 },
  seg: { flexDirection: "row", borderRadius: 999, padding: 4 },
  // 36 tall, in a 44-point switch.
  segBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999 },
  segText: { fontFamily: font.uiMedium, ...text.caption },
  text: { paddingHorizontal: 20, paddingTop: 8 },
  crumb: { marginBottom: 12 },
  label: { fontFamily: font.uiMedium, marginBottom: 4 },
  q: { fontFamily: font.uiBold, ...text.title, marginBottom: 16 },
  qVerse: { fontFamily: font.quran, lineHeight: 40 },
  next: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 24, padding: 12, borderRadius: 16 },
  nextPoster: { width: 88, aspectRatio: 16 / 9, borderRadius: 4 },
  nextTitle: { fontFamily: font.uiMedium },
  sib: { marginTop: 12 },
  sibHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", paddingHorizontal: 8, paddingTop: 12, paddingBottom: 8 },
  sibTitle: { fontFamily: font.uiMedium, ...text.lead },
});
