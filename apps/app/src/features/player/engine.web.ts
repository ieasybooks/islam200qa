// The website's player: one <video> element for the whole site, moved into the lesson's frame
// while it shows and parked out of sight otherwise, so the lesson plays on from the mini player.
// Safari plays HLS itself; other browsers use hls.js.
import type Hls from "hls.js";
import { POSTER_WIDTH } from "../../lib/media";
import type { Engine, EngineEvents, Meta } from "./types";

let video: HTMLVideoElement | null = null;
let parking: HTMLDivElement | null = null;
let hls: Hls | null = null;
let events: EngineEvents | null = null;
/** Counts loads, so one overtaken by the next stops where it is. */
let loads = 0;

export function webVideo(): HTMLVideoElement {
  if (video) return video;
  const v = document.createElement("video");
  v.playsInline = true;
  v.preload = "metadata";
  Object.assign(v.style, { width: "100%", height: "100%", objectFit: "contain", background: "#000", display: "block" });
  v.addEventListener("timeupdate", () => events?.time(v.currentTime));
  v.addEventListener("durationchange", () => {
    if (Number.isFinite(v.duration) && v.duration > 0) events?.duration(v.duration);
  });
  v.addEventListener("play", () => events?.playing(true));
  v.addEventListener("pause", () => events?.playing(false));
  v.addEventListener("ended", () => events?.ended());
  v.addEventListener("waiting", () => events?.status(true, null));
  v.addEventListener("playing", () => events?.status(false, null));
  v.addEventListener("canplay", () => events?.status(false, null));
  v.addEventListener("error", () => events?.status(false, v.error?.message || "error"));
  parking = document.createElement("div");
  Object.assign(parking.style, { position: "fixed", width: "1px", height: "1px", overflow: "hidden", opacity: "0", pointerEvents: "none", left: "0", bottom: "0" });
  parking.setAttribute("aria-hidden", "true");
  parking.appendChild(v);
  document.body.appendChild(parking);
  video = v;
  return v;
}

/** Shows the video in `frame`, until the release it returns parks it again (unless another frame took it). */
export function showVideoIn(frame: HTMLElement): () => void {
  const v = webVideo();
  if (v.parentElement !== frame) frame.appendChild(v);
  return () => {
    if (v.parentElement === frame) parking!.appendChild(v);
  };
}

const nativeHls = () => webVideo().canPlayType("application/vnd.apple.mpegurl") !== "";

function setMediaSession(meta: Meta) {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: meta.title,
    artist: meta.artist,
    artwork: [{ src: meta.artwork, sizes: `${POSTER_WIDTH}x${(POSTER_WIDTH * 9) / 16}`, type: "image/jpeg" }],
  });
}

/** Whether the source's metadata loaded (false when it failed). */
const metadata = (v: HTMLVideoElement) =>
  new Promise<boolean>((resolve) => {
    const done = (ok: boolean) => () => {
      v.removeEventListener("loadedmetadata", loaded);
      v.removeEventListener("error", failed);
      resolve(ok);
    };
    const loaded = done(true);
    const failed = done(false);
    v.addEventListener("loadedmetadata", loaded);
    v.addEventListener("error", failed);
  });

export const engine: Engine = {
  on(e) {
    events = e;
  },
  async load(uri, start, autoplay, rate, meta) {
    const v = webVideo();
    const me = ++loads;
    hls?.destroy();
    hls = null;
    setMediaSession(meta);
    // A new source resets the rate to the default.
    v.defaultPlaybackRate = rate;
    v.playbackRate = rate;
    const ready = metadata(v);
    if (uri.endsWith(".m3u8") && !nativeHls()) {
      const { default: HlsJs } = await import("hls.js");
      if (me !== loads) return;
      if (HlsJs.isSupported()) {
        const h = new HlsJs({ capLevelToPlayerSize: true, startPosition: start });
        // Its network failures never reach the <video>.
        h.on(HlsJs.Events.ERROR, (_, data) => {
          if (data.fatal && hls === h) events?.status(false, data.details);
        });
        hls = h;
        h.loadSource(uri);
        h.attachMedia(v);
        if (!(await ready) || me !== loads) return;
        if (autoplay) await v.play().catch(() => events?.playing(false));
        return;
      }
    }
    // The start as a media fragment, and play() before any await: Safari plays only from the tap itself.
    v.src = start > 0 ? `${uri}#t=${Math.floor(start)}` : uri;
    if (autoplay) void v.play().catch(() => events?.playing(false));
    if (!(await ready) || me !== loads) return;
    if (start > 0 && Math.abs(v.currentTime - start) > 2) v.currentTime = start;
  },
  play: () => void webVideo().play().catch(() => {}),
  pause: () => webVideo().pause(),
  seek: (t) => {
    webVideo().currentTime = t;
  },
  setRate: (r) => {
    const v = webVideo();
    v.defaultPlaybackRate = r;
    v.playbackRate = r;
  },
  time: () => webVideo().currentTime,
};
