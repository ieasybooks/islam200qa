import { useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import { Icon } from "../../components/svg";
import { Pill } from "../../components/ui";
import { canDownload, useDownload } from "../../lib/downloads";
import { usePalette } from "../../lib/theme";
import { DownloadSheet } from "./DownloadSheet";
import { Downloading } from "./Downloading";

/**
 * Downloads `ids` through the sheet: a pill with `label` for a chapter or the book, an icon that
 * shows the download's state for one lesson. The website has none.
 */
export function DownloadButton({ ids, heading, label }: { ids: string[]; heading: string; label?: string }) {
  const [open, setOpen] = useState(false);
  if (!canDownload) return null;
  return (
    <>
      {label ? (
        <Pill icon="dl" onPress={() => setOpen(true)}>
          {label}
        </Pill>
      ) : (
        <LessonIcon id={ids[0]!} onPress={() => setOpen(true)} />
      )}
      {open && <DownloadSheet ids={ids} heading={heading} onClose={() => setOpen(false)} />}
    </>
  );
}

function LessonIcon({ id, onPress }: { id: string; onPress: () => void }) {
  const p = usePalette();
  const { done, active } = useDownload(id);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="تنزيل" onPress={onPress} style={styles.icon}>
      {active ? <Downloading progress={active.progress} /> : <Icon name={done ? "dld" : "dl"} size={20} color={done ? p.acc : p.ink2} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  icon: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
});
