// Each lesson's media, made by scripts/media.ts: HLS to stream, the audio Listen plays, the files
// the apps download, and a poster.
const MEDIA_URL = (process.env.EXPO_PUBLIC_MEDIA_URL ?? "https://islam200qa-media.ieasybooks.com").replace(/\/$/, "");

export type Kind = "video" | "audio";

/** A lesson's files, in its folder. `video` has its sound, so it serves Listen too. */
export const FILES = { stream: "master.m3u8", video: "video.mp4", audio: "audio.m4a", poster: "poster.jpg" } as const;

/** The download's height: one of the stream's renditions, remuxed. */
export const DOWNLOAD_HEIGHT = 540;
/** The poster's width; it's 16:9. */
export const POSTER_WIDTH = 960;

export const mediaUrl = (id: string, file: keyof typeof FILES) => `${MEDIA_URL}/${id}/${FILES[file]}`;
