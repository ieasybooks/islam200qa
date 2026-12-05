// Each downloaded lesson is one file under the app's documents, lessons/<id>/video.mp4 or audio.m4a.
import { Directory, File, Paths } from "expo-file-system";
import { mediaUrl, type Kind } from "../media";
import { downloads, type Downloads } from "./store";

export const canDownload: boolean = true;

const root = new Directory(Paths.document, "lessons");
/** The files' names on the phone, kept whatever the server calls them. */
const NAME: Record<Kind, string> = { video: "video.mp4", audio: "audio.m4a" };
const PART = ".part";
const fileOf = (id: string, kind: Kind) => new File(root, id, NAME[kind]);

let scanned = false;
/** Finds the lessons downloaded before, once. */
export function scanDownloads() {
  if (scanned) return;
  scanned = true;
  const done: Downloads["done"] = {};
  try {
    if (root.exists)
      for (const dir of root.list())
        if (dir instanceof Directory)
          for (const f of dir.list()) {
            if (!(f instanceof File)) continue;
            if (f.name.endsWith(PART)) f.delete();
            else if (f.name === NAME.video) done[dir.name] = { kind: "video", size: f.size };
            else if (f.name === NAME.audio && !done[dir.name]) done[dir.name] = { kind: "audio", size: f.size };
          }
  } catch {
    // An unreadable folder: as if nothing were downloaded.
  }
  downloads.set({ done });
}

/** A downloaded lesson's file, to play instead of streaming. */
export function localFile(id: string): { uri: string; kind: Kind } | null {
  scanDownloads();
  const d = downloads.get().done[id];
  return d ? { uri: fileOf(id, d.kind).uri, kind: d.kind } : null;
}

function setActive(id: string, v: { kind: Kind; progress: number } | null) {
  const { [id]: _, ...rest } = downloads.get().active;
  downloads.set({ active: v ? { ...rest, [id]: v } : rest });
}

const aborts = new Map<string, AbortController>();
const queue: { id: string; kind: Kind }[] = [];
let running = false;

async function fetchOne(id: string, kind: Kind): Promise<void> {
  const abort = new AbortController();
  aborts.set(id, abort);
  const target = fileOf(id, kind);
  const part = new File(root, id, `${NAME[kind]}${PART}`);
  try {
    new Directory(root, id).create({ intermediates: true, idempotent: true });
    await File.downloadFileAsync(mediaUrl(id, kind), part, {
      idempotent: true,
      signal: abort.signal,
      onProgress: ({ bytesWritten, totalBytes }) => {
        if (aborts.get(id) === abort && totalBytes > 0) setActive(id, { kind, progress: Math.min(1, bytesWritten / totalBytes) });
      },
    });
    if (target.exists) target.delete();
    part.rename(target.name);
    // One file a lesson: the new one replaces the other kind.
    const other = fileOf(id, kind === "video" ? "audio" : "video");
    if (other.exists) other.delete();
    downloads.set({ done: { ...downloads.get().done, [id]: { kind, size: fileOf(id, kind).size } } });
  } catch {
    if (!abort.signal.aborted) downloads.set({ failed: { ...downloads.get().failed, [id]: kind } });
    try {
      if (part.exists) part.delete();
    } catch {
      // The next scan removes it.
    }
  } finally {
    if (aborts.get(id) === abort) aborts.delete(id);
    setActive(id, null);
  }
}

async function run() {
  if (running) return;
  running = true;
  while (queue.length) {
    const next = queue.shift()!;
    await fetchOne(next.id, next.kind);
  }
  running = false;
}

/** Downloads lessons one after another, skipping those already downloaded as `kind`. */
export function download(ids: string[], kind: Kind) {
  scanDownloads();
  const { done, active, failed } = downloads.get();
  const todo = ids.filter((id) => done[id]?.kind !== kind && !active[id]);
  downloads.set({ failed: Object.fromEntries(Object.entries(failed).filter(([id]) => !todo.includes(id))) });
  for (const id of todo) {
    queue.push({ id, kind });
    setActive(id, { kind, progress: 0 });
  }
  void run();
}

/** Stops a download, or takes it out of the queue. */
export function cancel(id: string) {
  const i = queue.findIndex((q) => q.id === id);
  if (i >= 0) {
    queue.splice(i, 1);
    setActive(id, null);
  }
  aborts.get(id)?.abort();
}

export function cancelAll() {
  for (const q of queue.splice(0)) setActive(q.id, null);
  for (const a of aborts.values()) a.abort();
}

export function remove(id: string) {
  try {
    const dir = new Directory(root, id);
    if (dir.exists) dir.delete();
  } catch {
    return;
  }
  const { [id]: _, ...done } = downloads.get().done;
  downloads.set({ done });
}
