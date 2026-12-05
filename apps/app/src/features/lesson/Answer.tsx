import { StyleSheet, Text, View } from "react-native";
import { Txt } from "../../components/ui";
import { parts, verse, type Part } from "../../lib/answer";
import { font, hairline, text, usePalette } from "../../lib/theme";

export function Paragraph({ text: paragraph }: { text: string }) {
  const p = usePalette();
  const runs = parts(paragraph);
  return (
    // Selectable, to copy a verse or a hadith from it.
    <Txt selectable style={styles.p}>
      {runs.map((r, i) =>
        r.kind === "verse" ? (
          <Text key={i} style={[styles.verse, { color: p.q }]}>
            {verse(r.text)}
          </Text>
        ) : r.kind === "ref" ? (
          // Its words held on one line, and kept to the right of what follows. The book spaces
          // most references already; one that touches a word gets its space here.
          <Text key={i} style={[styles.small, { color: p.ink2 }]}>
            {`${touches(runs[i - 1], "end") ? " " : ""}${r.text.replace(/ /g, "\u00A0")}\u200F${touches(runs[i + 1], "start") ? " " : ""}`}
          </Text>
        ) : r.kind === "note" ? (
          // Numbered as the notes under the answer are. No background: in the apps an inline
          // background fills the whole line's height.
          <Text key={i} style={[styles.small, { color: p.ink2 }]}>
            {`(${r.text})`}
          </Text>
        ) : (
          r.text
        ),
      )}
    </Txt>
  );
}

/** Whether the run next to a reference meets it with a letter, not a space or a mark. */
function touches(run: Part | undefined, side: "start" | "end") {
  if (!run) return false;
  const c = side === "start" ? run.text[0] : run.text.at(-1);
  return run.kind !== "text" || (!!c && /[\p{L}\p{N}]/u.test(c));
}

export function Notes({ notes }: { notes: string[] }) {
  const p = usePalette();
  if (!notes.length) return null;
  return (
    <View style={[styles.notes, { borderTopColor: p.line }]}>
      {notes.map((n, i) => (
        <Txt key={i} style={[styles.note, { color: p.ink2 }]}>
          {n}
        </Txt>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  p: { fontFamily: font.naskh, fontSize: 18, lineHeight: 36, marginBottom: 12 },
  verse: { fontFamily: font.quran, fontSize: 20 },
  small: { fontFamily: font.uiMedium, fontSize: 13 },
  notes: { marginTop: 24, paddingTop: 16, borderTopWidth: hairline, gap: 8 },
  note: { ...text.caption, lineHeight: 24 },
});
