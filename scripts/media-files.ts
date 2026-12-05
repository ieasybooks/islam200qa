// The lessons' media as scripts/media.ts writes it, for the scripts that serve and upload it.
import { readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";

/** media/out/<lesson>/: its HLS stream, the video and audio the apps download, and its poster. */
export const MEDIA_ROOT = join(import.meta.dir, "../media/out");

/** What each kind of file is served as, here and on R2. */
export const TYPES: Record<string, string> = {
  ".m3u8": "application/vnd.apple.mpegurl",
  ".m4s": "video/iso.segment",
  ".mp4": "video/mp4",
  ".m4a": "audio/mp4",
  ".jpg": "image/jpeg",
};

export const typeOf = (path: string) => TYPES[extname(path)] ?? "application/octet-stream";

export type MediaFile = { key: string; path: string; size: number };

/**
 * Every file of the lessons asked for (all by default), keyed by its path under the root with
 * forward slashes, lesson by lesson in the book's order. A lesson's `.tmp` folder, which
 * scripts/media.ts is still writing, isn't one.
 */
export function mediaFiles(root = MEDIA_ROOT, lessons?: string[]): MediaFile[] {
  const order = (id: string) => (id === "intro" ? 0 : id === "conclusion" ? 1e6 : Number(id));
  const ids = readdirSync(root)
    .filter((id) => !id.endsWith(".tmp") && statSync(join(root, id)).isDirectory())
    .filter((id) => !lessons || lessons.includes(id))
    .sort((a, b) => order(a) - order(b));
  const files: MediaFile[] = [];
  const walk = (dir: string, prefix: string) => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      const key = `${prefix}/${name}`;
      const stat = statSync(path);
      if (stat.isDirectory()) walk(path, key);
      else files.push({ key, path, size: stat.size });
    }
  };
  for (const id of ids) walk(join(root, id), id);
  return files;
}
