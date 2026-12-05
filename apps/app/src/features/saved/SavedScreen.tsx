import { StyleSheet, View } from "react-native";
import { LinkBox } from "../../components/LinkBox";
import { Page, PageTitle } from "../../components/Page";
import { Poster } from "../../components/Poster";
import { Bar, Muted, Txt } from "../../components/ui";
import { clock, countLessons } from "../../lib/ar";
import { crumb, lesson, type Lesson } from "../../lib/book";
import { lessonPath, SECTIONS } from "../../lib/site";
import { progressOf, useSaved } from "../../lib/state";
import { dark, font, text, usePalette } from "../../lib/theme";

export function SavedScreen() {
  const ids = useSaved((s) => s.saved);
  const list = ids.map((id) => lesson(id)).filter((l): l is Lesson => !!l);
  return (
    <Page>
      <PageTitle title={SECTIONS.saved.title} aside={list.length ? countLessons(list.length) : undefined} />
      {list.length === 0 ? (
        <Muted style={styles.empty}>احفظ ما تريد الرجوع إليه من الدروس بزر الحفظ في صفحة الدرس، فيظهر هنا</Muted>
      ) : (
        <View style={styles.list}>
          {list.map((l) => (
            <SavedRow key={l.id} l={l} />
          ))}
        </View>
      )}
    </Page>
  );
}

function SavedRow({ l }: { l: Lesson }) {
  const p = usePalette();
  const v = useSaved((s) => progressOf(s, l));
  return (
    <LinkBox href={lessonPath(l.id)} push style={styles.row} active={{ backgroundColor: p.s2 }}>
      <View style={styles.th}>
        <Poster id={l.id} style={StyleSheet.absoluteFill} />
        <Txt style={styles.dur}>{clock(l.dur)}</Txt>
        {v > 0 && <Bar value={v} track={dark.track} color={dark.lamp} style={styles.thBar} />}
      </View>
      <View style={styles.fill}>
        <Muted style={styles.label}>{l.label}</Muted>
        <Txt numberOfLines={2} style={styles.t}>
          {l.title}
        </Txt>
        {crumb(l) && <Muted numberOfLines={1}>{crumb(l)}</Muted>}
      </View>
    </LinkBox>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  empty: { paddingHorizontal: 20, ...text.body },
  list: { paddingHorizontal: 8, gap: 4 },
  // Its picture starts on the page's 20-point edge, as the text of other lists does.
  row: { flexDirection: "row", gap: 12, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, alignItems: "flex-start" },
  th: { width: 128, aspectRatio: 16 / 9, borderRadius: 4, overflow: "hidden" },
  dur: { position: "absolute", bottom: 4, end: 4, fontFamily: font.uiMedium, ...text.tiny, color: "#fff", backgroundColor: "rgba(0,0,0,0.72)", paddingHorizontal: 4, borderRadius: 4, overflow: "hidden" },
  thBar: { position: "absolute", start: 0, end: 0, bottom: 0, borderRadius: 0 },
  label: { fontFamily: font.uiMedium },
  t: { fontFamily: font.uiMedium },
});
