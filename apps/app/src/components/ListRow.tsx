import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { font, text, usePalette } from "../lib/theme";
import { LinkBox } from "./LinkBox";
import { card, Txt } from "./ui";

/**
 * A row in a list that links to its page (not when it's the page it's on, `here`): a column for a
 * number, a check or a ring, then its text, then what ends it. The current row is raised.
 */
export function ListRow({ lead, children, end, href, current, here }: { lead: ReactNode; children: ReactNode; end?: ReactNode; href: string; current?: boolean; here?: boolean }) {
  const p = usePalette();
  return (
    <LinkBox href={href} here={here} push style={[styles.row, (current || here) && card(p)]} active={{ backgroundColor: p.s2 }}>
      <View style={styles.lead}>{lead}</View>
      <View style={styles.body}>{children}</View>
      {end}
    </LinkBox>
  );
}

/** A lesson's number in the lead column, in the accent while it's the one being watched. */
export function Badge({ children, on }: { children: string; on?: boolean }) {
  const p = usePalette();
  return <Txt style={[styles.badge, { color: on ? p.acc : p.ink2 }]}>{children}</Txt>;
}

/** What holds rows: their own padding puts their text on the page's 20-point edge. */
export const listGutter = { paddingHorizontal: 8 };

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 12, borderRadius: 12 },
  lead: { width: 32, minHeight: 24, alignItems: "center", justifyContent: "center" },
  body: { flex: 1, minWidth: 0 },
  badge: { fontFamily: font.uiMedium, ...text.caption, lineHeight: 24, textAlign: "center" },
});
