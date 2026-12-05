import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mediaFiles, typeOf, type MediaFile } from "./media-files.ts";
import { pending, upload, type Bucket } from "./upload-media.ts";

function tree(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), "media-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

describe("mediaFiles", () => {
  const root = tree({
    "10/master.m3u8": "m",
    "10/360/000.m4s": "seg",
    "2/poster.jpg": "jpg",
    "conclusion/audio.m4a": "a",
    "intro/video.mp4": "v",
    "3.tmp/poster.jpg": "half-written",
  });

  test("lists every lesson's files in the book's order, under keys with slashes", () => {
    expect(mediaFiles(root).map((f) => f.key)).toEqual(["intro/video.mp4", "2/poster.jpg", "10/360/000.m4s", "10/master.m3u8", "conclusion/audio.m4a"]);
  });

  test("skips a lesson still being made", () => {
    expect(mediaFiles(root).some((f) => f.key.startsWith("3"))).toBe(false);
  });

  test("keeps to the lessons asked for, with each file's size", () => {
    expect(mediaFiles(root, ["10"]).map(({ key, size }) => ({ key, size }))).toEqual([
      { key: "10/360/000.m4s", size: 3 },
      { key: "10/master.m3u8", size: 1 },
    ]);
  });
});

test("each kind of file has its type", () => {
  expect(["a/master.m3u8", "a/360/000.m4s", "a/360/init_0.mp4", "a/audio.m4a", "a/poster.jpg", "a/notes.txt"].map(typeOf)).toEqual([
    "application/vnd.apple.mpegurl",
    "video/iso.segment",
    "video/mp4",
    "audio/mp4",
    "image/jpeg",
    "application/octet-stream",
  ]);
});

const file = (key: string, size: number): MediaFile => ({ key, path: `/nowhere/${key}`, size });

test("pending leaves out what the bucket has at the same size", () => {
  const files = [file("1/a", 1), file("1/b", 2), file("1/c", 3)];
  expect(pending(files, new Map([["1/a", 1], ["1/b", 5]])).map((f) => f.key)).toEqual(["1/b", "1/c"]);
});

describe("upload", () => {
  const bucket = (fail: Record<string, number> = {}) => {
    const put: string[] = [];
    const b: Bucket = {
      sizes: async () => new Map(),
      put: async (f) => {
        if ((fail[f.key] ?? 0) > 0) {
          fail[f.key]!--;
          throw new Error("HTTP 500");
        }
        put.push(f.key);
      },
    };
    return { b, put };
  };
  const files = Array.from({ length: 40 }, (_, i) => file(`${i}/poster.jpg`, 10));
  const wait = async () => {};

  test("puts every file once, a few at a time", async () => {
    const { b, put } = bucket();
    const lines: string[] = [];
    await upload(b, files, { at: 4, wait, log: (l) => lines.push(l) });
    expect(put.toSorted()).toEqual(files.map((f) => f.key).toSorted());
    expect(lines.at(-1)).toStartWith("40/40 files");
  });

  test("tries a file again after a failure", async () => {
    const { b, put } = bucket({ "3/poster.jpg": 2 });
    await upload(b, files, { at: 4, wait });
    expect(put).toContain("3/poster.jpg");
  });

  test("gives up on a file that fails three times", async () => {
    const { b } = bucket({ "3/poster.jpg": 3 });
    await expect(upload(b, files, { at: 4, wait })).rejects.toThrow("uploading 3/poster.jpg: HTTP 500");
  });
});
