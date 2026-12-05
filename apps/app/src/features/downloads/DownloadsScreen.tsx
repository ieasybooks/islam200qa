import { Pressable, StyleSheet, View } from "react-native";
import { KIND_ICON } from "../../components/icons";
import { Badge, listGutter, ListRow } from "../../components/ListRow";
import { Page, PageTitle } from "../../components/Page";
import { Icon } from "../../components/svg";
import { card, Muted, Pill, Txt } from "../../components/ui";
import { clock, countLessons, length, SEP, size } from "../../lib/ar";
import { badge, lesson, LESSONS, TOTAL_SECONDS } from "../../lib/book";
import { cancel, cancelAll, canDownload, download, remove, useDownloads } from "../../lib/downloads";
import { lessonPath, SECTIONS } from "../../lib/site";
import { font, text, usePalette } from "../../lib/theme";
import { DownloadButton } from "./DownloadButton";
import { Downloading } from "./Downloading";

const ALL = LESSONS.map((l) => l.id);

export function DownloadsScreen() {
  const p = usePalette();
  const d = useDownloads();
  if (!canDownload)
    return (
      <Page>
        <PageTitle title={SECTIONS.downloads.title} />
        <Muted style={styles.empty}>التنزيل في تطبيق الجوال، لتشاهد الدروس أو تسمعها دون اتصال</Muted>
      </Page>
    );
  const ids = ALL.filter((id) => d.done[id] || d.active[id] || d.failed[id]);
  const have = Object.keys(d.done).length;
  const total = Object.values(d.done).reduce((s, x) => s + x.size, 0);
  const busy = Object.keys(d.active).length;
  return (
    <Page>
      <PageTitle title={SECTIONS.downloads.title} />
      {have || busy ? (
        <View style={[styles.sum, card(p)]}>
          <View style={styles.fill}>
            <Txt style={styles.sumTitle}>{have ? countLessons(have) : `يُنزَّل ${countLessons(busy)}`}</Txt>
            <Muted>{have && busy ? `ويُنزَّل ${countLessons(busy)}` : total ? `${size(total)} على جهازك` : "تشاهدها أو تسمعها دون اتصال"}</Muted>
          </View>
          {busy > 0 && (
            <Pill tone="soft" onPress={cancelAll}>
              إيقاف
            </Pill>
          )}
        </View>
      ) : (
        // Nothing yet: a line, as Saved has, not an empty card.
        <Muted style={styles.empty}>نزّل درسًا أو بابًا من صفحته لتشاهده أو تسمعه دون اتصال</Muted>
      )}
      <View style={[listGutter, styles.list]}>
        {ids.map((id) => {
          const l = lesson(id)!;
          const done = d.done[id];
          const active = d.active[id];
          const failed = d.failed[id];
          const kind = done?.kind ?? active?.kind ?? failed!;
          return (
            <ListRow
              key={id}
              lead={<Badge>{badge(l)}</Badge>}
              href={lessonPath(id)}
              end={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={done ? "حذف" : active ? "إيقاف" : "أعد المحاولة"}
                  onPress={() => (done ? remove(id) : active ? cancel(id) : download([id], kind))}
                  hitSlop={4}
                  style={styles.act}
                >
                  {active ? <Downloading progress={active.progress} /> : <Icon name={done ? "trash" : "dl"} size={20} color={p.ink2} />}
                </Pressable>
              }
            >
              <Txt numberOfLines={2} style={styles.t}>
                {l.title}
              </Txt>
              <View style={styles.kind}>
                <Icon name={KIND_ICON[kind]} size={14} color={p.ink2} />
                <Muted>{done ? [kind === "video" ? "فيديو" : "صوت", size(done.size), clock(l.dur)].join(SEP) : `${l.label}${SEP}${active ? "يُنزَّل" : "تعذّر التنزيل"}`}</Muted>
              </View>
            </ListRow>
          );
        })}
      </View>
      <View style={[styles.whole, card(p)]}>
        <View style={styles.fill}>
          <Txt style={styles.wholeTitle}>الكتاب كله</Txt>
          <Muted>
            {countLessons(LESSONS.length)}{SEP}{length(TOTAL_SECONDS)}
          </Muted>
        </View>
        <DownloadButton ids={ALL} heading="الكتاب كله" label="تنزيل" />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  empty: { paddingHorizontal: 20, ...text.body },
  sum: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 16, padding: 16, borderRadius: 16 },
  sumTitle: { fontFamily: font.uiMedium, ...text.lead },
  list: { paddingTop: 8 },
  t: { fontFamily: font.uiMedium },
  kind: { flexDirection: "row", alignItems: "center", gap: 4 },
  act: { width: 40, height: 40, marginVertical: -8, alignItems: "center", justifyContent: "center" },
  whole: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 16, marginTop: 24, padding: 16, borderRadius: 16 },
  wholeTitle: { fontFamily: font.uiMedium },
});
