import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { BackBar, Page } from "../../components/Page";
import { Mark } from "../../components/svg";
import { Muted, Txt } from "../../components/ui";
import { APP_PAGE } from "../../lib/meta";
import { Title } from "../../lib/title";
import { Only } from "../../lib/responsive";
import { APP_NAME } from "../../lib/site";
import { STORES, type Store } from "../../lib/stores";
import { font, text, usePalette } from "../../lib/theme";

// islam200qa.ieasybooks.com/app: the app in the three stores. A phone leaves for its own store
// before the page shows (lib/stores, app/+html.tsx), so this is what a computer sees, and a phone
// whose store we can't tell: the stores' own Arabic badges, and on wide windows a QR code of this
// page for the reader's phone.

/** The badges' height; each keeps its own proportions. */
const HEIGHT = 48;

const BADGES: { store: Store; label: string; ratio: number; image: ImageSourcePropType }[] = [
  { store: "appStore", label: "App Store", ratio: 119.66408 / 40, image: require("../../../assets/stores/app-store-ar.svg") },
  { store: "googlePlay", label: "Google Play", ratio: 564 / 168, image: require("../../../assets/stores/google-play-ar.webp") },
  { store: "appGallery", label: "HUAWEI AppGallery", ratio: 400 / 120, image: require("../../../assets/stores/appgallery-ar.webp") },
];

/** This page's address, drawn by scripts/store-qr.ts. */
const QR: ImageSourcePropType = require("../../../assets/stores/qr.svg");

export function StoresScreen() {
  const p = usePalette();
  return (
    <Page>
      <Title page={APP_PAGE.title} />
      <BackBar />
      <View style={styles.pg}>
        <Mark height={32} color={p.acc} />
        <Txt accessibilityRole="header" style={styles.h}>
          {APP_PAGE.heading}
        </Txt>
        <Txt style={styles.lead}>دروس الكتاب على هاتفك وجهازك اللوحي: تشاهد كل درس أو تستمع إليه، وتنزّله فيديو أو صوتًا لتسمعه دون إنترنت.</Txt>
        <View style={styles.badges}>
          {/* Plain anchors: under Link asChild, Pressable drops target and rel. */}
          {BADGES.map((b) => (
            <a key={b.store} href={STORES[b.store]} target="_blank" rel="noopener noreferrer" aria-label={`تنزيل ${APP_NAME} من ${b.label}`} style={anchor}>
              <Image source={b.image} style={{ width: Math.round(HEIGHT * b.ratio), height: HEIGHT }} />
            </a>
          ))}
        </View>
        <Only on="wide">
          <View style={styles.scan}>
            <Image source={QR} accessibilityLabel={`رمز QR لصفحة تطبيق ${APP_NAME}`} style={[styles.qr, { borderColor: p.line }]} />
            <Muted style={styles.scanText}>على حاسوبك؟ امسح الرمز بكاميرا هاتفك، يأخذك إلى متجر تطبيقاته.</Muted>
          </View>
        </Only>
      </View>
    </Page>
  );
}

const anchor = { display: "block", borderRadius: 8 } as const;

const styles = StyleSheet.create({
  pg: { paddingHorizontal: 20, paddingBottom: 32 },
  h: { fontFamily: font.uiBold, ...text.page, marginTop: 16 },
  lead: { ...text.lead, lineHeight: 30, marginTop: 12 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 16, marginTop: 24 },
  scan: { flexDirection: "row", alignItems: "center", gap: 24, marginTop: 32 },
  qr: { width: 160, height: 160, borderRadius: 12, borderWidth: 1 },
  scanText: { ...text.body, flex: 1, maxWidth: 320 },
});
