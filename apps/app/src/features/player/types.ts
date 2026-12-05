export type Meta = { title: string; artist: string; artwork: string };

export type EngineEvents = {
  time: (seconds: number) => void;
  duration: (seconds: number) => void;
  playing: (playing: boolean) => void;
  ended: () => void;
  status: (loading: boolean, error: string | null) => void;
};

/** The platform's player: expo-video in the apps, a <video> element (with hls.js) on the web. */
export type Engine = {
  on: (events: EngineEvents) => void;
  load: (uri: string, start: number, autoplay: boolean, rate: number, meta: Meta) => Promise<void>;
  play: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
  setRate: (rate: number) => void;
  time: () => number;
};

/** What the lesson's frame asks of the picture in it. */
export type SurfaceHandle = { fullscreen: () => void; pip: () => void };

/** The picture tells its frame when it has drawn the lesson, so the poster over it can go. */
export type SurfaceProps = { onFirstFrame: () => void };
