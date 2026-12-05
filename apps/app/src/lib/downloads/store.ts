import type { Kind } from "../media";
import { createStore, useStore } from "../store";

export type Downloads = {
  done: Record<string, { kind: Kind; size: number }>;
  /** Downloading or waiting their turn: how far, 0–1. */
  active: Record<string, { kind: Kind; progress: number }>;
  /** The last try failed (not stopped). */
  failed: Record<string, Kind>;
};

/** Written by files.ts only. */
export const downloads = createStore<Downloads>({ done: {}, active: {}, failed: {} });

export const useDownloads = <S = Downloads>(select?: (d: Downloads) => S) => useStore(downloads, select);

export const useDownload = (id: string) => ({ done: useDownloads((d) => d.done[id]), active: useDownloads((d) => d.active[id]) });
