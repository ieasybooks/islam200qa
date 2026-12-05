// Serves media/out (made by scripts/media.ts) for development, as R2 will: CORS for the website,
// byte ranges for the downloads and the audio, HLS's types. The phone reaches it on the LAN.
//
//   bun scripts/serve-media.ts [port]       then EXPO_PUBLIC_MEDIA_URL=http://<this Mac>:<port>
import { existsSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { MEDIA_ROOT as root, typeOf } from "./media-files.ts";

const port = Number(process.argv[2] ?? 8790);
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Range", "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges" };

Bun.serve({
  port,
  hostname: "0.0.0.0",
  fetch(req) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    const rel = normalize(decodeURIComponent(new URL(req.url).pathname));
    const path = join(root, rel);
    if (!path.startsWith(root) || !existsSync(path) || !statSync(path).isFile()) return new Response("not found", { status: 404, headers: CORS });
    const file = Bun.file(path);
    const size = file.size;
    const headers = { ...CORS, "Content-Type": typeOf(path), "Accept-Ranges": "bytes", "Cache-Control": "no-cache" };
    const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
    if (range) {
      const start = range[1] ? Number(range[1]) : size - Number(range[2]);
      const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
      return new Response(file.slice(start, end + 1), { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) } });
    }
    return new Response(req.method === "HEAD" ? null : file, { headers: { ...headers, "Content-Length": String(size) } });
  },
});
console.log(`media on http://0.0.0.0:${port} from ${root}`);
