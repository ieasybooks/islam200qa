import { Pressable, StyleSheet, View } from "react-native";
import { KIND_ICON } from "../../components/icons";
import { Sheet } from "../../components/Sheet";
import { Icon } from "../../components/svg";
import { Muted, Pill, Txt } from "../../components/ui";
import { countLessons, size } from "../../lib/ar";
import { bytes } from "../../lib/book";
import { cancel, download, remove, useDownloads } from "../../lib/downloads";
import type { Kind } from "../../lib/media";
import { font, text, usePalette } from "../../lib/theme";

const KINDS: { kind: Kind; name: string; sub: string }[] = [
  { kind: "video", name: "فيديو وصوت", sub: "بجودة متوسطة، ويُسمع كذلك" },
  { kind: "audio", name: "صوت فقط", sub: "أصغر بكثير" },
];

/** Mounted only while open: it follows every download's progress. */
export function DownloadSheet({ ids, heading, onClose }: { ids: string[]; heading: string; onClose: () => void }) {
  const p = usePalette();
  const d = useDownloads();
  const have = ids.filter((id) => d.done[id]);
  const busy = ids.filter((id) => d.active[id]);
  const failed = ids.some((id) => d.failed[id]);
  const many = ids.length > 1;
  return (
    <Sheet onClose={onClose}>
      {(close) => (
        <>
          <Txt style={styles.h}>{heading}</Txt>
          <Muted style={styles.sub}>
            {failed ? "تعذّر التنزيل، تحقّق من اتصالك ثم أعد المحاولة" : many ? `${countLessons(ids.length)}، تشاهدها أو تسمعها دون اتصال` : "تشاهده أو تسمعه دون اتصال"}
          </Muted>
          {KINDS.map(({ kind, name, sub }) => {
            const all = ids.every((id) => d.done[id]?.kind === kind);
            return (
              <Pressable
                key={kind}
                accessibilityRole="button"
                disabled={all}
                onPress={() => {
                  download(ids, kind);
                  close();
                }}
                style={({ pressed }) => [styles.opt, { backgroundColor: p.s2, opacity: all ? 0.55 : pressed ? 0.75 : 1 }]}
              >
                <Icon name={KIND_ICON[kind]} size={20} color={p.ink2} />
                <View style={styles.fill}>
                  <Txt style={styles.optName}>{name}</Txt>
                  <Muted>{all ? "منزّل" : sub}</Muted>
                </View>
                <Muted style={styles.size}>{size(bytes(ids, kind))}</Muted>
              </Pressable>
            );
          })}
          {(have.length > 0 || busy.length > 0) && (
            <View style={styles.two}>
              {busy.length > 0 && (
                <Pill tone="soft" onPress={() => busy.forEach(cancel)} style={styles.fill}>
                  إيقاف التنزيل
                </Pill>
              )}
              {have.length > 0 && (
                <Pill
                  tone="soft"
                  icon="trash"
                  onPress={() => {
                    have.forEach(remove);
                    close();
                  }}
                  style={styles.fill}
                >
                  {many ? `حذف ${countLessons(have.length)}` : "حذف التنزيل"}
                </Pill>
              )}
            </View>
          )}
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  h: { fontFamily: font.uiMedium, ...text.lead, paddingHorizontal: 4 },
  sub: { paddingHorizontal: 4, paddingBottom: 16 },
  opt: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 16, marginBottom: 8 },
  optName: { fontFamily: font.uiMedium },
  size: { fontFamily: font.uiMedium },
  two: { flexDirection: "row", gap: 8, marginTop: 8 },
});
