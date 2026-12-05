// What's playing, for every screen: the lesson, the clock, and the next lesson counting down at the
// end. One player for the app (engine.ts, engine.web.ts); watch or listen is the reader's setting.
import { Platform } from "react-native";
import { SEP } from "../../lib/ar";
import { lesson, nextOf, type Lesson } from "../../lib/book";
import { localFile } from "../../lib/downloads";
import { mediaUrl } from "../../lib/media";
import { APP_NAME } from "../../lib/site";
import { AUTOPLAY_SECONDS, getSaved, setLast, setMode, setPosition, type Mode } from "../../lib/state";
import { createStore, useStore } from "../../lib/store";
import { OPEN_APP_EVENT } from "../../lib/stores";
import { engine } from "./engine";

type PlayerState = {
  /** The lesson loaded, or null before the first. */
  id: string | null;
  playing: boolean;
  time: number;
  duration: number;
  loading: boolean;
  error: string | null;
  rate: number;
  /** The next lesson, and when (Date.now()) it starts, after this one ended. */
  upNext: { id: string; at: number } | null;
};

const player = createStore<PlayerState>({ id: null, playing: false, time: 0, duration: 0, loading: false, error: null, rate: 1, upNext: null });

export const usePlayer = <S>(select: (s: PlayerState) => S) => useStore(player, select);

/** The player as a lesson sees it: its clock when it's the one loaded, its length otherwise. */
export function useLesson(l: Lesson) {
  const current = usePlayer((s) => s.id === l.id);
  return {
    current,
    playing: usePlayer((s) => current && s.playing),
    loading: usePlayer((s) => current && s.loading),
    error: usePlayer((s) => (current ? s.error : null)),
    upNext: usePlayer((s) => (current ? s.upNext : null)),
    time: usePlayer((s) => (current ? s.time : 0)),
    duration: usePlayer((s) => (current ? s.duration : l.dur)),
  };
}

let upNextTimer: ReturnType<typeof setTimeout> | null = null;
let lastSaved = 0;
let loadedUri = "";

function save(force = false) {
  const { id, time, duration } = player.get();
  if (!id) return;
  if (!force && Math.abs(time - lastSaved) < 5) return;
  lastSaved = time;
  setPosition(id, time, duration);
}

export const PLAY_ERROR = "تعذّر تشغيل الدرس، تحقّق من اتصالك بالإنترنت";

// While a source loads, the clock and the end are the previous one's (iOS plays it on until the new
// one is ready; a browser reports 0 before the start applies), not the lesson now loaded.
engine.on({
  time(t) {
    if (player.get().loading) return;
    player.set({ time: t });
    save();
  },
  duration(d) {
    player.set({ duration: d });
  },
  playing(playing) {
    player.set({ playing });
    if (!playing) save(true);
  },
  status(loading, error) {
    player.set({ loading, error });
  },
  ended() {
    const { id, duration, loading } = player.get();
    if (!id || loading) return;
    player.set({ playing: false, time: duration });
    setPosition(id, duration, duration);
    const next = nextOf(id);
    if (!next || !getSaved().autoplay) return;
    player.set({ upNext: { id: next.id, at: Date.now() + AUTOPLAY_SECONDS * 1000 } });
    upNextTimer = setTimeout(() => open(next.id), AUTOPLAY_SECONDS * 1000);
  },
});

export function cancelUpNext() {
  if (upNextTimer) clearTimeout(upNextTimer);
  upNextTimer = null;
  player.set({ upNext: null });
}

/** A downloaded video serves both modes; a downloaded audio serves Listen, and Watch streams. */
function sourceOf(id: string, mode: Mode) {
  const local = localFile(id);
  return local && (local.kind === "video" || mode === "listen") ? local.uri : mediaUrl(id, mode === "watch" ? "stream" : "audio");
}

// Safari plays only from the tap itself, so nothing from a tap to engine.load may wait.
function load(id: string, at: number, autoplay: boolean) {
  const l = lesson(id)!;
  loadedUri = sourceOf(id, getSaved().mode);
  engine.load(loadedUri, at, autoplay, player.get().rate, { title: l.title, artist: `${l.label}${SEP}${APP_NAME}`, artwork: mediaUrl(id, "poster") }).catch((e: unknown) => {
    player.set({ loading: false, error: String(e) });
  });
}

/** Loads a lesson where the reader stopped (a finished one starts over: its place is 0). */
function open(id: string) {
  const l = lesson(id);
  if (!l) return;
  cancelUpNext();
  const start = getSaved().pos[id] ?? 0;
  lastSaved = start;
  player.set({ id, time: start, duration: l.dur, playing: false, loading: true, error: null });
  setLast(id);
  load(id, start, true);
}

/** Plays `id`: resumes it when it's loaded, from the start when it had ended. */
export function play(id: string) {
  const s = player.get();
  if (s.id !== id || s.error) return open(id);
  cancelUpNext();
  if (s.duration && s.time >= s.duration - 0.5) engine.seek(0);
  engine.play();
}

export function toggle(id: string) {
  const s = player.get();
  if (s.id === id && s.playing) engine.pause();
  else play(id);
}

export function playUpNext() {
  const { upNext } = player.get();
  if (upNext) open(upNext.id);
}

export function seek(t: number) {
  cancelUpNext();
  const { duration } = player.get();
  const to = Math.max(0, Math.min(duration || t, t));
  engine.seek(to);
  player.set({ time: to });
}

/** Moves the lesson `by` seconds, when it's the one loaded. */
export function skip(id: string, by: number) {
  const { id: loaded, time } = player.get();
  if (loaded === id) seek(time + by);
}

const RATES = [1, 1.25, 1.5, 1.75, 2, 0.75];
export function cycleRate() {
  const i = RATES.indexOf(player.get().rate);
  const rate = RATES[(i + 1) % RATES.length]!;
  engine.setRate(rate);
  player.set({ rate });
}

/** Watch or listen; a loaded lesson carries on from the same moment, from another file if it needs one. */
export function switchMode(mode: Mode) {
  setMode(mode);
  const { id, playing } = player.get();
  if (!id || sourceOf(id, mode) === loadedUri) return;
  const at = engine.time();
  player.set({ loading: true, error: null });
  load(id, at, playing);
}

// The website's app bar takes the reader to the app at the same lesson: the page stops playing,
// and won't start the next lesson either.
if (Platform.OS === "web" && typeof window !== "undefined") {
  window.addEventListener(OPEN_APP_EVENT, () => {
    cancelUpNext();
    engine.pause();
  });
}
