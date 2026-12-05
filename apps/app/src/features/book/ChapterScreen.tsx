import { useCallback, useMemo } from "react";
import { FlatList, Platform, StyleSheet, View, type ListRenderItem } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { listGutter } from "../../components/ListRow";
import { BackBar, column } from "../../components/Page";
import { Bar, Muted, Txt } from "../../components/ui";
import { ar, countLessons, length, SEP } from "../../lib/ar";
import { lesson, lessonsIn, range, seconds, type Chapter, type Node } from "../../lib/book";
import { Title } from "../../lib/title";
import { useLayout } from "../../lib/responsive";
import { useSaved } from "../../lib/state";
import { font, text, usePalette } from "../../lib/theme";
import { DownloadButton } from "../downloads/DownloadButton";
import { LessonRow } from "./LessonRow";

const ORDINALS = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن"];
const chapterName = (c: Chapter) => `الباب ${ORDINALS[c.id - 1] ?? ar(c.id)}`;

type Item = { k: "group"; title: string; depth: number; ids: string[]; key: string } | { k: "lesson"; id: string; key: string };

function flatten(ns: Node[], depth = 0, out: Item[] = []): Item[] {
  for (const n of ns) {
    if ("lessons" in n) for (const id of n.lessons) out.push({ k: "lesson", id, key: id });
    else {
      out.push({ k: "group", title: n.title, depth, ids: lessonsIn(n.children), key: `${depth}:${n.title}:${out.length}` });
      flatten(n.children, depth + 1, out);
    }
  }
  return out;
}

export function ChapterScreen({ c }: { c: Chapter }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const items = useMemo(() => flatten(c.children), [c]);
  // Counted with the list's header, which comes first.
  const sticky = useMemo(() => items.flatMap((it, i) => (it.k === "group" && it.depth === 0 ? [i + 1] : [])), [items]);
  const renderItem = useCallback<ListRenderItem<Item>>(
    ({ item }) =>
      item.k === "lesson" ? (
        <View style={listGutter}>
          <LessonRow l={lesson(item.id)!} />
        </View>
      ) : item.depth === 0 ? (
        <View style={[styles.grp, { backgroundColor: p.bg }]}>
          <Txt accessibilityRole="header" style={styles.grpTitle}>
            {item.title}
          </Txt>
          <Muted>
            {countLessons(item.ids.length)}{SEP}{length(seconds(item.ids))}
          </Muted>
        </View>
      ) : (
        <Txt style={[styles.sub, { color: item.depth === 1 ? p.ink : p.ink2 }]}>{item.title}</Txt>
      ),
    [p],
  );
  return (
    <View style={[styles.fill, { paddingTop: insets.top }]}>
      {/* Top-level headings stick while their lessons scroll. The apps draw the rows as they come
          into view, so a long chapter opens at once; the website has every row, as links, in the
          page rendered ahead of time. */}
      <FlatList
        data={items}
        keyExtractor={keyOf}
        renderItem={renderItem}
        stickyHeaderIndices={sticky}
        ListHeaderComponent={<Head c={c} />}
        initialNumToRender={Platform.OS === "web" ? items.length : 10}
        // Rows beyond the first screen come in small batches, so they don't crowd the page's
        // slide in.
        windowSize={7}
        maxToRenderPerBatch={6}
        updateCellsBatchingPeriod={120}
        contentContainerStyle={[layout.style(column), styles.list]}
      />
    </View>
  );
}

const keyOf = (it: Item) => it.key;

function Head({ c }: { c: Chapter }) {
  const done = useSaved((s) => c.lessons.filter((id) => s.done[id]).length);
  const n = c.lessons.length;
  return (
    <View style={styles.head}>
      <Title page={c.title} />
      <BackBar>
        <DownloadButton ids={c.lessons} heading={c.title} label="تنزيل الباب" />
      </BackBar>
      <View style={styles.headIn}>
        <Muted>{chapterName(c)}</Muted>
        <Txt accessibilityRole="header" style={styles.title}>
          {c.title}
        </Txt>
        <Muted>
          {countLessons(n)}{SEP}{length(seconds(c.lessons))}{SEP}الأسئلة {range(c)}
        </Muted>
        {done > 0 && (
          <View style={styles.pr}>
            <Muted>
              {ar(done)} من {ar(n)}
            </Muted>
            <Bar value={done / n} style={styles.fill} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  head: { paddingBottom: 20 },
  headIn: { paddingHorizontal: 20, paddingTop: 4 },
  title: { fontFamily: font.uiBold, ...text.page, marginTop: 4 },
  pr: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16 },
  list: { paddingBottom: 24 },
  grp: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 12, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
  grpTitle: { flex: 1, fontFamily: font.uiMedium, ...text.lead },
  sub: { fontFamily: font.uiMedium, ...text.caption, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4 },
});
