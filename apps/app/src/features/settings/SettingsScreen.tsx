import Constants from "expo-constants";
import { Fragment, type ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Switch, View } from "react-native";
import type { IconName } from "../../components/icons";
import { LinkBox } from "../../components/LinkBox";
import { Page, PageTitle } from "../../components/Page";
import { Icon, Mark } from "../../components/svg";
import { card, Muted, Txt } from "../../components/ui";
import { ar, countSeconds } from "../../lib/ar";
import { useShare } from "../../lib/share";
import { APP_NAME, SECTIONS, SITE } from "../../lib/site";
import { AUTOPLAY_SECONDS, setAutoplay, useSaved } from "../../lib/state";
import { font, hairline, usePalette } from "../../lib/theme";
import { infoLinks } from "../about/pages";

function Row({ icon, title, sub, end, onPress, href }: { icon: IconName; title: string; sub?: string; end?: ReactNode; onPress?: () => void; href?: string }) {
  const p = usePalette();
  const body = (
    <>
      <Icon name={icon} size={20} color={p.ink2} />
      <View style={styles.fill}>
        <Txt>{title}</Txt>
        {sub && <Muted>{sub}</Muted>}
      </View>
      {end ?? (href && <Icon name="chev" size={16} color={p.ink2} />)}
    </>
  );
  if (href)
    return (
      <LinkBox href={href} push style={styles.row} active={{ backgroundColor: p.s2 }}>
        {body}
      </LinkBox>
    );
  if (!onPress) return <View style={styles.row}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, pressed && { backgroundColor: p.s2 }]}>
      {body}
    </Pressable>
  );
}

const ios = Platform.OS === "ios";

function Group({ title, children }: { title: string; children: ReactNode }) {
  const p = usePalette();
  return (
    <>
      <Muted style={styles.groupTitle}>{title}</Muted>
      <View style={[styles.group, card(p)]}>{children}</View>
    </>
  );
}

function Line() {
  const p = usePalette();
  return <View style={[styles.line, { backgroundColor: p.line }]} />;
}

export function SettingsScreen() {
  const p = usePalette();
  const autoplay = useSaved((s) => s.autoplay);
  const [share, copied] = useShare();
  const version = Constants.expoConfig?.version;
  return (
    <Page>
      <PageTitle title={SECTIONS.settings.title} />
      <Group title="التشغيل">
        <Row
          icon="skipf"
          title="تشغيل الدرس التالي تلقائيًا"
          sub={`يبدأ بعد ${countSeconds(AUTOPLAY_SECONDS)} من انتهاء الدرس`}
          // iPhones: a white thumb on the accent, as iOS draws them. Android and the website: the
          // thumb in the accent on a paler track, as Android draws them (activeThumbColor is
          // React Native Web's thumb when on).
          end={
            <Switch
              value={autoplay}
              onValueChange={setAutoplay}
              trackColor={{ true: ios ? p.acc : p.accSoft, false: p.track }}
              thumbColor={ios ? "#fff" : autoplay ? p.acc : p.ink2}
              {...({ activeThumbColor: p.acc } as object)}
              accessibilityLabel="تشغيل الدرس التالي تلقائيًا"
            />
          }
        />
      </Group>
      <Group title="التطبيق">
        {infoLinks("ar").map((x) => (
          <Fragment key={x.id}>
            <Row icon={x.icon} title={x.label} href={x.path} />
            <Line />
          </Fragment>
        ))}
        <Row icon="share" title="شارك التطبيق" sub={copied ? "نُسخ الرابط" : undefined} onPress={() => void share(`${APP_NAME}: العقيدة الإسلامية في دروس مصوّرة`, SITE)} />
      </Group>
      <View style={styles.ver}>
        <Mark height={28} color={p.acc} />
        {version && <Muted>الإصدار {ar(version)}</Muted>}
        <Muted>من تطوير الكتب المُيسّرة</Muted>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  groupTitle: { fontFamily: font.uiMedium, paddingHorizontal: 32, paddingTop: 24, paddingBottom: 8 },
  group: { marginHorizontal: 16, borderRadius: 16, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 16, minHeight: 56 },
  line: { height: hairline, marginStart: 48 },
  ver: { alignItems: "center", gap: 8, paddingVertical: 32 },
});
