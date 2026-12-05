// The apps' player: one expo-video player for the whole app, so a lesson keeps playing from the
// mini player, in the background and on the lock screen. VideoSurface shows its picture.
import { createVideoPlayer, type VideoPlayer } from "expo-video";
import type { Engine, EngineEvents } from "./types";

let p: VideoPlayer | null = null;
let events: EngineEvents | null = null;
/** Where to start and whether to play, once the source is ready: expo-video can't seek before. */
let pending: { start: number; autoplay: boolean } | null = null;

function applyPending(pl: VideoPlayer) {
  if (!pending || pl.status !== "readyToPlay") return;
  const { start, autoplay } = pending;
  pending = null;
  if (start > 0 && Math.abs(pl.currentTime - start) > 1) pl.currentTime = start;
  if (autoplay) pl.play();
}

export function nativePlayer(): VideoPlayer {
  if (p) return p;
  // No builder options (videoChangeFrameRateStrategy): with them, Android builds the player off its
  // main thread and throws.
  const pl = createVideoPlayer(null);
  pl.timeUpdateEventInterval = 0.5;
  pl.staysActiveInBackground = true;
  pl.showNowPlayingNotification = true;
  pl.addListener("timeUpdate", ({ currentTime }) => events?.time(currentTime));
  pl.addListener("playingChange", ({ isPlaying }) => events?.playing(isPlaying));
  pl.addListener("playToEnd", () => events?.ended());
  pl.addListener("sourceLoad", ({ duration }) => {
    if (duration > 0) events?.duration(duration);
  });
  pl.addListener("statusChange", ({ status, error }) => {
    events?.status(status === "loading", status === "error" ? (error?.message ?? "error") : null);
    applyPending(pl);
  });
  p = pl;
  return pl;
}

export const engine: Engine = {
  on(e) {
    events = e;
  },
  async load(uri, start, autoplay, rate, meta) {
    const pl = nativePlayer();
    pending = { start, autoplay };
    await pl.replaceAsync({ uri, metadata: meta });
    pl.playbackRate = rate;
    applyPending(pl);
  },
  play: () => nativePlayer().play(),
  pause: () => nativePlayer().pause(),
  seek: (t) => {
    nativePlayer().currentTime = t;
  },
  setRate: (r) => {
    nativePlayer().playbackRate = r;
  },
  time: () => nativePlayer().currentTime,
};
