import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Mark } from "../components/svg";
import { Muted, Pill, Txt } from "../components/ui";
import { NOT_FOUND, notFoundMeta } from "../lib/meta";
import { Title } from "../lib/title";
import { lessonPath } from "../lib/site";
import { font, text, usePalette } from "../lib/theme";

export const generateMetadata = notFoundMeta;

export default function NotFound() {
  const p = usePalette();
  return (
    <View style={styles.box}>
      <Title page={NOT_FOUND} />
      <Mark height={48} color={p.acc} />
      <Txt style={styles.h}>{NOT_FOUND}</Txt>
      {/* The address isolated left to right, so its slash stays at its start. */}
      <Muted style={styles.sub}>{`ربما تغيّر عنوانها. الأسئلة على عناوين أرقامها، مثل ⁦${lessonPath("14")}⁩.`}</Muted>
      <Pill onPress={() => router.replace("/")}>إلى فهرس الكتاب</Pill>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  h: { fontFamily: font.uiBold, ...text.title, textAlign: "center" },
  sub: { textAlign: "center", marginBottom: 8 },
});
