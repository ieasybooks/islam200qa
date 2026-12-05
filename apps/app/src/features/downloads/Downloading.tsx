import { StyleSheet, View } from "react-native";
import { Icon, Ring } from "../../components/svg";
import { usePalette } from "../../lib/theme";

/** A download's progress around ✕, centred in the 40-point button that holds it. */
export function Downloading({ progress }: { progress: number }) {
  const p = usePalette();
  return (
    <>
      <View style={styles.ring}>
        <Ring size={32} value={progress} track={p.track} color={p.acc} width={2.6} />
      </View>
      <Icon name="x" size={12} color={p.acc} />
    </>
  );
}

const styles = StyleSheet.create({
  ring: { position: "absolute", top: 0, bottom: 0, start: 0, end: 0, alignItems: "center", justifyContent: "center" },
});
