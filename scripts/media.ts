// Makes the lessons' media from their YouTube videos, into media/out/<lesson>/:
//
//   master.m3u8                 HLS for streaming: 720p, 540p and 360p video (H.264), sharing
//   720/ 540/ 360/ audio/       one AAC audio rendition; each folder is a playlist (index.m3u8),
//                               its init.mp4 and 6-second fMP4 segments
//   video.mp4                   the download for watching offline: the 540p video and the audio
//   audio.m4a                   the download for listening offline, and what Listen plays
//   poster.jpg                  a frame from the video, shown before it plays
//
// The audio is the video's soundtrack, mono, its loudness evened out (EBU R128, -16 LUFS).
// Downloads are remuxed from the stream's segments, so they are the same encode.
//
//   bun scripts/media.ts                 every lesson not made yet, in the book's order
//   bun scripts/media.ts 14 intro        those lessons (made again)
//
// Sources go to media/src and are deleted once a lesson is made; it stops while the disk has
// less than MIN_FREE_GB free. The downloads' sizes go to content/media.json, for the app's book.
// It works the Mac hard: `taskpolicy -b bun scripts/media.ts` keeps it to the efficiency cores.
import { $ } from "bun";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statfsSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DOWNLOAD_HEIGHT, FILES, POSTER_WIDTH } from "../apps/app/src/lib/media";
import type { Lesson } from "../apps/app/src/lib/shape";
import { readBook } from "./build-content";

const root = join(import.meta.dir, "..");
const SRC = join(root, "media/src");
const OUT = join(root, "media/out");
const MIN_FREE_GB = 6;
const lessons = readBook().lessons;

const freeGb = () => {
  const s = statfsSync(root);
  return (s.bavail * s.bsize) / 1e9;
};

/** yt-dlp's finished file: the merged video, not a format or a fragment left by a stopped run. */
const finished = (yt: string) => (f: string) => f === `${yt}.mkv` || f === `${yt}.mp4` || f === `${yt}.webm`;

async function fetchSource(yt: string): Promise<string> {
  const have = existsSync(SRC) ? readdirSync(SRC).find(finished(yt)) : undefined;
  if (have) return join(SRC, have);
  mkdirSync(SRC, { recursive: true });
  // H.264 up to 1080p (YouTube's 1080p is about 1.2 Mbps) and the best audio.
  // YouTube asks bots to sign in when it sees too many downloads: pace them, and wait it out.
  for (const wait of [0, 120, 600, 1800]) {
    if (wait) {
      console.error(`${yt}\twaiting ${wait}s before trying again`);
      await Bun.sleep(wait * 1000);
    }
    try {
      await $`yt-dlp --quiet --no-warnings --no-playlist --sleep-requests 2 -f ${"bv*[height<=1080][vcodec^=avc1]+ba/b[height<=1080]"} --merge-output-format mkv -o ${join(SRC, "%(id)s.%(ext)s")} -- ${yt}`;
      break;
    } catch (e) {
      if (wait === 1800) throw e;
    }
  }
  const got = readdirSync(SRC).find(finished(yt));
  if (!got) throw new Error(`yt-dlp left no file for ${yt}`);
  return join(SRC, got);
}

const RENDITIONS = [
  { height: 720, maxrate: "1200k" },
  { height: 540, maxrate: "800k" },
  { height: 360, maxrate: "400k" },
];
if (!RENDITIONS.some((r) => r.height === DOWNLOAD_HEIGHT)) throw new Error(`no ${DOWNLOAD_HEIGHT}p rendition to download`);

async function make(id: string, src: string) {
  const tmp = join(OUT, `${id}.tmp`);
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const split = RENDITIONS.map((_, i) => `[s${i}]`).join("");
  const scales = RENDITIONS.map((r, i) => `[s${i}]scale=-2:${r.height}:flags=lanczos[v${r.height}]`).join(";");
  const filter = `[0:v]split=${RENDITIONS.length}${split};${scales};[0:a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]`;
  const maps = [...RENDITIONS.flatMap((r) => ["-map", `[v${r.height}]`]), "-map", "[a]"];
  const rates = RENDITIONS.flatMap((r, i) => [`-crf:v:${i}`, "23", `-maxrate:v:${i}`, r.maxrate, `-bufsize:v:${i}`, `${parseInt(r.maxrate) * 2}k`]);
  const streams = [...RENDITIONS.map((r, i) => `v:${i},agroup:aud,name:${r.height}`), "a:0,agroup:aud,name:audio,default:yes"].join(" ");
  // Two-second GOPs, no scene cuts: every rendition's segments start on the same frame.
  await $`ffmpeg -hide_banner -loglevel error -y -i ${src} -filter_complex ${filter} ${maps} -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -g 60 -keyint_min 60 -sc_threshold 0 ${rates} -c:a aac_at -b:a 64k -ac 1 -f hls -hls_time 6 -hls_playlist_type vod -hls_segment_type fmp4 -hls_fmp4_init_filename init.mp4 -hls_segment_filename ${join(tmp, "%v/%03d.m4s")} -master_pl_name ${FILES.stream} -var_stream_map ${streams} ${join(tmp, "%v/index.m3u8")}`;
  const hls = ["-allowed_extensions", "ALL", "-extension_picky", "0"];
  await $`ffmpeg -hide_banner -loglevel error -y ${hls} -i ${join(tmp, `${DOWNLOAD_HEIGHT}/index.m3u8`)} ${hls} -i ${join(tmp, "audio/index.m3u8")} -map 0:v -map 1:a -c copy -movflags +faststart ${join(tmp, FILES.video)}`;
  await $`ffmpeg -hide_banner -loglevel error -y ${hls} -i ${join(tmp, "audio/index.m3u8")} -c copy -movflags +faststart ${join(tmp, FILES.audio)}`;
  await $`ffmpeg -hide_banner -loglevel error -y -ss 3 -i ${src} -frames:v 1 -vf scale=${POSTER_WIDTH}:-2 -q:v 4 ${join(tmp, FILES.poster)}`;
  rmSync(join(OUT, id), { recursive: true, force: true });
  renameSync(tmp, join(OUT, id));
}

const made = (id: string) => existsSync(join(OUT, id, FILES.stream));

/** Records the downloads' sizes of the lessons made here, keeping those of lessons made elsewhere. */
function recordSizes() {
  const file = join(root, "content/media.json");
  const sizes = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, Lesson["size"]>) : {};
  for (const l of lessons) {
    if (!made(l.id)) continue;
    const size = (f: string) => statSync(join(OUT, l.id, f)).size;
    sizes[l.id] = { video: size(FILES.video), audio: size(FILES.audio) };
  }
  const lines = lessons.filter((l) => sizes[l.id]).map((l) => `  ${JSON.stringify(l.id)}: ${JSON.stringify(sizes[l.id])}`);
  writeFileSync(file, `{\n${lines.join(",\n")}\n}\n`);
}

const asked = process.argv.slice(2);
const todo = asked.length ? lessons.filter((l) => asked.includes(l.id)) : lessons.filter((l) => !made(l.id));
console.log(`${todo.length} lessons to make`);
// The next lesson's video downloads while this one encodes.
const fetching = (i: number) => (todo[i] ? fetchSource(todo[i]!.yt).then((src) => ({ src }), (error: unknown) => ({ error })) : null);
let next = fetching(0);
for (let i = 0; i < todo.length; i++) {
  const l = todo[i]!;
  if (freeGb() < MIN_FREE_GB) {
    console.error(`stopping: ${freeGb().toFixed(1)} GB free`);
    process.exitCode = 1;
    break;
  }
  const t0 = performance.now();
  const got = await next!;
  next = fetching(i + 1);
  if ("error" in got) {
    console.error(`${l.id}\tfetch failed: ${String(got.error).slice(0, 200)}`);
    process.exitCode = 1;
    continue;
  }
  const t1 = performance.now();
  try {
    await make(l.id, got.src);
    rmSync(got.src, { force: true });
    console.log(`${l.id}\t${l.dur}s\twaited ${((t1 - t0) / 1000).toFixed(0)}s\tencode ${((performance.now() - t1) / 1000).toFixed(0)}s`);
  } catch (e) {
    console.error(`${l.id}\tencode failed: ${String(e).slice(0, 200)}`);
    process.exitCode = 1;
  }
}
recordSizes();
