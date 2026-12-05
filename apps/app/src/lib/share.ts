import { useState } from "react";
import { Platform, Share } from "react-native";

/** Shares a link with the system's sheet. A browser without one copies the link instead. */
async function share(text: string, url: string): Promise<"shared" | "copied" | "failed"> {
  if (Platform.OS !== "web")
    // Android's sheet takes only a message.
    return Share.share(Platform.OS === "ios" ? { message: text, url } : { message: `${text}\n${url}` }).then(
      () => "shared" as const,
      () => "failed" as const,
    );
  const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
  if (nav.share) {
    const shared = await nav.share({ text, url }).then(
      () => true,
      // The reader closing the sheet is an AbortError; anything else falls back to copying.
      (e: unknown) => e instanceof DOMException && e.name === "AbortError",
    );
    if (shared) return "shared";
  }
  if (!navigator.clipboard) return "failed";
  return navigator.clipboard.writeText(url).then(
    () => "copied" as const,
    () => "failed" as const,
  );
}

/** share(), and whether it just copied the link, to say so. */
export function useShare() {
  const [copied, setCopied] = useState(false);
  const run = async (text: string, url: string) => {
    if ((await share(text, url)) !== "copied") return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return [run, copied] as const;
}
