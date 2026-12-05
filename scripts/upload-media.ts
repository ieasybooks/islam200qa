// Uploads the lessons' media (media/out, from scripts/media.ts) to islam200qa-media.ieasybooks.com,
// the islam200qa-media bucket: each file under its path, with its type. A file already there with
// the same size is left alone, so a stopped upload carries on where it was. After replacing a
// lesson's files, purge its prefix on Cloudflare (ieasybooks/infrastructure's README, "Islam in
// 200 Q&A media").
//
// Run it on the Mac with the media, with the bucket's upload keys from the vault. From an
// ieasybooks/infrastructure checkout next to this one, for every lesson or the ones named:
//
//   mise run vault:run ISLAM200QA_MEDIA_ACCESS_KEY_ID ISLAM200QA_MEDIA_SECRET_ACCESS_KEY -- \
//     bun run --cwd ../islam200qa media:upload [lesson...]
import { mediaFiles, typeOf, type MediaFile } from "./media-files.ts";

export type Bucket = {
  /** Every key in the bucket and its size. */
  sizes(): Promise<Map<string, number>>;
  put(file: MediaFile): Promise<void>;
};

/** The files the bucket doesn't have as they are here. */
export const pending = (files: MediaFile[], there: Map<string, number>) => files.filter((f) => there.get(f.key) !== f.size);

/** Uploads them a few at a time, each tried up to three times; reports progress as it goes. */
export async function upload(bucket: Bucket, files: MediaFile[], opts: { at?: number; log?: (line: string) => void; wait?: (ms: number) => Promise<void> } = {}) {
  const { at = 16, log = () => {}, wait = (ms) => Bun.sleep(ms) } = opts;
  const total = files.reduce((n, f) => n + f.size, 0);
  let done = 0;
  let bytes = 0;
  let next = 0;
  const start = Date.now();
  // Every half minute, once there's a rate to go by, and at the end.
  let told = start;
  const tell = (force = false) => {
    const now = Date.now();
    if (!force && now - told < 30_000) return;
    told = now;
    const rate = bytes / Math.max(1, (now - start) / 1000);
    const left = rate ? Math.round((total - bytes) / rate / 60) : 0;
    log(`${done}/${files.length} files, ${gb(bytes)} of ${gb(total)} GB, ${(rate / 1e6).toFixed(1)} MB/s${done < files.length ? `, about ${left} min left` : ""}`);
  };
  const worker = async () => {
    while (next < files.length) {
      const file = files[next++]!;
      for (let attempt = 1; ; attempt++) {
        try {
          await bucket.put(file);
          break;
        } catch (e) {
          if (attempt === 3) throw new Error(`uploading ${file.key}: ${e instanceof Error ? e.message : e}`);
          await wait(2000 * attempt);
        }
      }
      done++;
      bytes += file.size;
      tell();
    }
  };
  await Promise.all(Array.from({ length: Math.min(at, files.length) }, worker));
  tell(true);
}

const gb = (n: number) => (n / 1e9).toFixed(2);

/** islam200qa-media through R2's S3 API. */
export function r2Bucket(accessKeyId: string, secretAccessKey: string): Bucket {
  const client = new Bun.S3Client({
    accessKeyId,
    secretAccessKey,
    bucket: "islam200qa-media",
    endpoint: "https://aaed7434338705aa46de5e4e3575e02b.r2.cloudflarestorage.com",
    region: "auto",
  });
  return {
    async sizes() {
      const sizes = new Map<string, number>();
      let continuationToken: string | undefined;
      do {
        const page = await client.list({ maxKeys: 1000, continuationToken });
        for (const o of page.contents ?? []) sizes.set(o.key, o.size ?? -1);
        continuationToken = page.isTruncated ? page.nextContinuationToken : undefined;
      } while (continuationToken);
      return sizes;
    },
    async put(file) {
      await client.write(file.key, Bun.file(file.path), { type: typeOf(file.key) });
    },
  };
}

if (import.meta.main) {
  const id = process.env.ISLAM200QA_MEDIA_ACCESS_KEY_ID;
  const secret = process.env.ISLAM200QA_MEDIA_SECRET_ACCESS_KEY;
  if (!id || !secret) {
    console.error("ISLAM200QA_MEDIA_ACCESS_KEY_ID and ISLAM200QA_MEDIA_SECRET_ACCESS_KEY must hold the bucket's upload keys; see the top of this file.");
    process.exit(2);
  }
  const lessons = process.argv.slice(2);
  const bucket = r2Bucket(id, secret);
  const files = mediaFiles(undefined, lessons.length ? lessons : undefined);
  const todo = pending(files, await bucket.sizes());
  console.log(`${files.length} files here, ${files.length - todo.length} already in the bucket, ${todo.length} to upload`);
  await upload(bucket, todo, { log: (line) => console.log(line) });
  // What the bucket holds now, against what's here.
  const left = pending(files, await bucket.sizes());
  if (left.length) {
    console.error(`still missing or different in the bucket: ${left.length}, such as ${left.slice(0, 5).map((f) => f.key).join(", ")}`);
    process.exit(1);
  }
  console.log(`the bucket has all ${files.length} files as they are here`);
}
