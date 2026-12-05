import { useDeferredValue, useMemo, useState } from "react";
import { FlatList, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Badge, listGutter, ListRow } from "../../components/ListRow";
import { column } from "../../components/Page";
import { Icon } from "../../components/svg";
import { card, IconButton, Muted, Txt, useTextStart } from "../../components/ui";
import { ar, countResults } from "../../lib/ar";
import { badge, crumb } from "../../lib/book";
import { goBack } from "../../lib/nav";
import { useLayout } from "../../lib/responsive";
import { lessonPath, SECTIONS } from "../../lib/site";
import { font, text, usePalette } from "../../lib/theme";
import { Title } from "../../lib/title";
import { search, type Hit } from "./search";

function Marked({ text: value, marks, style }: { text: string; marks: [number, number][]; style?: object }) {
  const p = usePalette();
  const parts: { t: string; on: boolean }[] = [];
  let at = 0;
  for (const [a, b] of marks) {
    if (a > at) parts.push({ t: value.slice(at, a), on: false });
    parts.push({ t: value.slice(a, b), on: true });
    at = b;
  }
  if (at < value.length) parts.push({ t: value.slice(at), on: false });
  return (
    <Txt style={style}>
      {parts.map((x, i) =>
        x.on ? (
          <Text key={i} style={{ backgroundColor: p.hl, color: p.ink }}>
            {x.t}
          </Text>
        ) : (
          x.t
        ),
      )}
    </Txt>
  );
}

export function SearchScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const start = useTextStart();
  const [q, setQ] = useState("");
  const query = useDeferredValue(q);
  const hits = useMemo(() => search(query), [query]);
  const inQ = hits?.filter((h) => h.where === "q").length ?? 0;
  return (
    <View style={[styles.fill, { paddingTop: insets.top }]}>
      <Title page={SECTIONS.search.title} />
      <View style={[styles.head, layout.style(column)]}>
        <IconButton icon="back" label="رجوع" onPress={goBack} />
        <View style={[styles.field, card(p)]} {...({ dataSet: { field: "" } } as object)}>
          <Icon name="search" size={20} color={p.ink2} />
          <TextInput
            autoFocus
            value={q}
            onChangeText={setQ}
            placeholder="ابحث في الأسئلة والأجوبة"
            placeholderTextColor={p.ink2}
            returnKeyType="search"
            accessibilityLabel={SECTIONS.search.title}
            style={[styles.input, { color: p.ink }, Platform.OS !== "web" && start]}
            // React Native Web gives a field dir="auto", which an empty field reads as left to
            // right, the placeholder too: it runs right to left, as the page does.
            {...(Platform.OS === "web" ? ({ dir: "rtl" } as object) : null)}
          />
          {q !== "" && <IconButton icon="x" label="مسح" size={16} box={32} color={p.ink2} onPress={() => setQ("")} />}
        </View>
      </View>
      <FlatList
        data={hits ?? []}
        keyExtractor={(h) => `${h.where}${h.lesson.id}`}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[layout.style(column), listGutter, styles.list]}
        ListHeaderComponent={
          <Muted style={styles.meta}>
            {!hits ? "اكتب كلمة أو أكثر، كالشفاعة أو الإحسان أو القدر" : hits.length ? `${countResults(hits.length)}: ${ar(inQ)} في الأسئلة، و${ar(hits.length - inQ)} في الأجوبة` : "لا نتائج، جرّب كلمة أخرى"}
          </Muted>
        }
        ListFooterComponent={<View style={{ height: insets.bottom }} />}
        renderItem={({ item }: { item: Hit }) => (
          <ListRow lead={<Badge>{badge(item.lesson)}</Badge>} href={lessonPath(item.lesson.id)}>
            {item.where === "q" ? (
              <Marked text={item.text} marks={item.marks} style={styles.q} />
            ) : (
              <>
                <Txt style={styles.q}>{item.lesson.title}</Txt>
                <Marked text={item.text} marks={item.marks} style={[styles.snip, { color: p.ink2 }]} />
              </>
            )}
            {crumb(item.lesson) && (
              <Muted numberOfLines={1} style={styles.crumb}>
                {crumb(item.lesson)}
              </Muted>
            )}
          </ListRow>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  head: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 8, paddingVertical: 8 },
  field: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingStart: 12, paddingEnd: 4, borderRadius: 12 },
  input: { flex: 1, fontFamily: font.ui, fontSize: 16, height: 44, ...(Platform.OS === "web" ? { outlineStyle: "none" } : null) } as object,
  list: { paddingBottom: 32 },
  meta: { paddingHorizontal: 12, paddingVertical: 8 },
  q: { fontFamily: font.uiMedium },
  snip: { fontFamily: font.naskh, fontSize: 15, lineHeight: 28, marginTop: 4 },
  crumb: { marginTop: 4 },
});
