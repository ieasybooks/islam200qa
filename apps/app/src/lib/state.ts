// What the app remembers on the device: where the reader stopped in each lesson, which lessons they
// finished and saved, and their settings. In AsyncStorage (localStorage on the web), never sent anywhere.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState, Platform } from "react-native";
import { LESSONS, type Lesson } from "./book";
import { createStore, useStore } from "./store";

export type Mode = "watch" | "listen";

/** How long the next lesson waits, when one ends and autoplay is on. */
export const AUTOPLAY_SECONDS = 5;

export type Saved = {
  /** Where the reader stopped in each lesson, in seconds. */
  pos: Record<string, number>;
  done: Record<string, true>;
  /** The lesson played last. */
  last: string | null;
  /** Newest first. */
  saved: string[];
  /** Play the next lesson when one ends. */
  autoplay: boolean;
  mode: Mode;
};

const KEY = "islam200qa.v1";
const state = createStore<Saved>({ pos: {}, done: {}, last: null, saved: [], autoplay: true, mode: "watch" });

/** A lesson watched or heard this far is done. */
const DONE_AT = 0.9;

// Changes are written a moment later, together; what's still waiting is written at once when the
// page is closed or hidden, or the app leaves the screen.
let timer: ReturnType<typeof setTimeout> | null = null;
function write() {
  if (timer) clearTimeout(timer);
  timer = null;
  void AsyncStorage.setItem(KEY, JSON.stringify(state.get())).catch(() => {});
}
function update(patch: Partial<Saved>) {
  state.set(patch);
  if (timer) clearTimeout(timer);
  timer = setTimeout(write, 400);
}
const flush = () => timer && write();
if (Platform.OS !== "web") AppState.addEventListener("change", (s) => s !== "active" && flush());
else if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
}

export async function loadState() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return;
    const s = JSON.parse(raw) as Partial<Saved>;
    state.set({
      pos: s.pos ?? {},
      done: s.done ?? {},
      last: s.last ?? null,
      saved: Array.isArray(s.saved) ? s.saved : [],
      autoplay: s.autoplay !== false,
      mode: s.mode === "listen" ? "listen" : "watch",
    });
  } catch {
    // Unreadable storage: start clean.
  }
}

export const getSaved = state.get;

/** Where the reader is in a lesson; reaching DONE_AT marks it done, to start over next time. */
export function setPosition(id: string, seconds: number, duration: number) {
  const s = state.get();
  const finished = duration > 0 && seconds >= duration * DONE_AT;
  const pos = { ...s.pos, [id]: finished ? 0 : Math.floor(seconds) };
  const done = finished && !s.done[id] ? { ...s.done, [id]: true as const } : s.done;
  update({ pos, done, last: id });
}

export const setLast = (id: string) => update({ last: id });

export function toggleSaved(id: string) {
  const { saved } = state.get();
  update({ saved: saved.includes(id) ? saved.filter((x) => x !== id) : [id, ...saved] });
}

export const setAutoplay = (autoplay: boolean) => update({ autoplay });
export const setMode = (mode: Mode) => update({ mode });

export const useSaved = <S = Saved>(select?: (s: Saved) => S) => useStore(state, select);
export const useIsSaved = (id: string) => useSaved((s) => s.saved.includes(id));

/** How far the reader is through a lesson, 0–1. */
export function progressOf(s: Saved, l: Lesson): number {
  if (s.done[l.id]) return 1;
  return l.dur > 0 ? Math.min(1, (s.pos[l.id] ?? 0) / l.dur) : 0;
}

export function totals(s: Saved) {
  let done = 0;
  let seconds = 0;
  for (const l of LESSONS) {
    if (s.done[l.id]) {
      done++;
      seconds += l.dur;
    } else seconds += Math.min(l.dur, s.pos[l.id] ?? 0);
  }
  return { done, seconds };
}
