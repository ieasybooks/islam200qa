import { Link, usePathname } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinkBox } from "../../components/LinkBox";
import { Icon, Mark } from "../../components/svg";
import { card, Txt } from "../../components/ui";
import { APP_NAME } from "../../lib/site";
import { font, hairline, text, usePalette } from "../../lib/theme";
import { infoLinks } from "../about/pages";
import { MiniPlayer } from "../player/MiniPlayer";
import { LINKS, linkOf } from "./tabs";

export function Sidebar() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const current = linkOf(pathname);
  return (
    <View style={[styles.side, { borderEndColor: p.line, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 16 }]}>
      <Link href="/" asChild>
        <Pressable style={styles.brand}>
          <Mark height={28} color={p.acc} />
          <Txt style={styles.brandText}>{APP_NAME}</Txt>
        </Pressable>
      </Link>
      {LINKS.map((link) => {
        const on = link === current;
        return (
          <LinkBox key={link.path} href={link.path} here={link.path === pathname} style={[styles.link, on && card(p)]} active={on ? undefined : { backgroundColor: p.s2 }}>
            <Icon name={link.icon} size={20} color={on ? p.acc : p.ink2} />
            <Txt style={[styles.linkText, { color: on ? p.ink : p.ink2 }]}>{link.title}</Txt>
          </LinkBox>
        );
      })}
      <View style={styles.fill} />
      <MiniPlayer flat />
      <View style={styles.foot}>
        {infoLinks("ar").map((x) => (
          <Link key={x.id} href={x.path as never} style={[styles.footLink, { color: p.ink2 }]}>
            {x.label}
          </Link>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  side: { width: 240, borderEndWidth: hairline, paddingHorizontal: 12, gap: 4 },
  brand: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingBottom: 24 },
  brandText: { flex: 1, fontFamily: font.uiBold, ...text.body },
  link: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  linkText: { fontSize: 15, lineHeight: 20 },
  fill: { flex: 1 },
  foot: { paddingHorizontal: 12, paddingTop: 12 },
  footLink: { fontFamily: font.ui, fontSize: 13, lineHeight: 24 },
});
