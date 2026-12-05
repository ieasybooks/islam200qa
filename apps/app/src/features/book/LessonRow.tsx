import { StyleSheet, View } from "react-native";
import { Badge, ListRow } from "../../components/ListRow";
import { Icon } from "../../components/svg";
import { Bar, Muted, Txt } from "../../components/ui";
import { clock } from "../../lib/ar";
import { badge, type Lesson } from "../../lib/book";
import { useDownload } from "../../lib/downloads";
import { lessonPath } from "../../lib/site";
import { useSaved } from "../../lib/state";
import { usePalette } from "../../lib/theme";

/** A lesson in a list: its number (a check once done), its question, its length. The one being watched, or whose page this is (`here`), stands out. */
export function LessonRow({ l, here = false }: { l: Lesson; here?: boolean }) {
  const p = usePalette();
  const done = useSaved((s) => !!s.done[l.id]);
  const pos = useSaved((s) => s.pos[l.id] ?? 0);
  const last = useSaved((s) => s.last === l.id) && !done;
  const current = last || here;
  const downloaded = useDownload(l.id).done;
  return (
    <ListRow
      current={current}
      here={here}
      href={lessonPath(l.id)}
      // The number stays once it's done, as readers cite questions by it; a check by its length says so.
      lead={<Badge on={current}>{badge(l)}</Badge>}
      end={
        <View style={styles.end}>
          {done && <Icon name="check" size={14} color={p.acc} stroke={2.2} />}
          {downloaded && <Icon name="dld" size={14} color={p.acc} />}
          <Muted>{clock(l.dur)}</Muted>
        </View>
      }
    >
      <Txt numberOfLines={2} style={done && { color: p.ink2 }}>
        {l.title}
      </Txt>
      {last && pos > 0 && <Bar value={pos / l.dur} style={styles.bar} />}
    </ListRow>
  );
}

const styles = StyleSheet.create({
  end: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 24 },
  bar: { marginTop: 8 },
});
