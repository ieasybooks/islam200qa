import { Link, router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Dir } from "../../components/Dir";
import { BackBar, Page } from "../../components/Page";
import { Mark } from "../../components/svg";
import { Muted, Pill, Txt } from "../../components/ui";
import { Title } from "../../lib/title";
import { infoPath } from "../../lib/site";
import { font, hairline, text, usePalette } from "../../lib/theme";
import { infoLinks } from "./pages";
import { PAGES, runs, type PageId } from "./texts";

export function InfoScreen({ page, lang }: { page: PageId; lang: "ar" | "en" }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const t = PAGES[page][lang];
  const en = lang === "en";
  return (
    <Dir dir={en ? "ltr" : "rtl"} lang={lang} style={styles.fill}>
      <Title page={t.title} en={en} />
      <Page>
        <BackBar />
        <View style={styles.pg}>
          <Mark height={32} color={p.acc} />
          <Txt accessibilityRole="header" style={styles.h}>
            {t.title}
          </Txt>
          {t.updated && <Muted style={styles.upd}>{t.updated}</Muted>}
          <Txt style={styles.lead}>{t.lead}</Txt>
          {t.sections.map((s) => (
            <View key={s.title}>
              <Txt accessibilityRole="header" style={styles.h3}>
                {s.title}
              </Txt>
              {s.body.map((para, i) => (
                <Txt key={i} style={styles.p}>
                  {runs(para).map((r, j) =>
                    r.href ? (
                      <Link key={j} href={r.href as never} target={r.href.startsWith("/") ? undefined : "_blank"} style={[styles.a, { color: p.acc }]}>
                        {r.text}
                      </Link>
                    ) : (
                      r.text
                    ),
                  )}
                </Txt>
              ))}
            </View>
          ))}
          <View style={[styles.more, { borderTopColor: p.line }]}>
            {infoLinks(lang)
              .filter((x) => x.id !== page)
              .map((x) => (
                <Pill key={x.id} onPress={() => router.replace(x.path as never)}>
                  {x.label}
                </Pill>
              ))}
            <Pill tone="soft" onPress={() => router.replace(infoPath(page, en ? "ar" : "en") as never)}>
              {en ? "العربية" : "English"}
            </Pill>
          </View>
          <View style={{ height: insets.bottom }} />
        </View>
      </Page>
    </Dir>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  pg: { paddingHorizontal: 20, paddingBottom: 32 },
  h: { fontFamily: font.uiBold, ...text.page, marginTop: 16 },
  upd: { marginTop: 4 },
  lead: { ...text.lead, lineHeight: 30, marginTop: 12 },
  h3: { fontFamily: font.uiMedium, ...text.lead, marginTop: 24, marginBottom: 4 },
  p: { lineHeight: 28, marginTop: 4 },
  a: { textDecorationLine: "underline" },
  more: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 24, paddingTop: 16, borderTopWidth: hairline },
});
