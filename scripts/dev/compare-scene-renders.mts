import { execFileSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { changedBlocks } from "../../src/puzzles/_shared/pixel-diff";

/**
 * Counts the changed blocks (the render proof's own measure) between a scene's renders in the working tree and those at
 * a git ref, file by file. `pnpm tsx scripts/dev/compare-scene-renders.mts <scene key> [ref]`, default `origin/main`.
 */
const [key, ref = "origin/main"] = process.argv.slice(2);
if (!key) throw new Error("name a scene, e.g. room-12");
const dir = path.posix.join("public", "scene-difference", key);

async function luminance(source: Buffer) {
  const { data, info } = await sharp(source).greyscale().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
}

let total = 0;
const files = (await readdir(dir)).filter((name) => /-(original|altered)\.webp$/.test(name)).sort();
for (const file of files) {
  const now = await luminance(await readFile(path.join(dir, file)));
  const then = await luminance(execFileSync("git", ["show", `${ref}:${dir}/${file}`], { maxBuffer: 1 << 26 }));
  if (now.width !== then.width || now.height !== then.height) throw new Error(`${file} changed size`);
  const { changed } = changedBlocks(then.data, now.data, now.width, now.height);
  const count = changed.reduce((sum, block) => sum + block, 0);
  let peak = 0;
  for (let i = 0; i < now.data.length; i++) peak = Math.max(peak, Math.abs(now.data[i] - then.data[i]));
  total += count;
  console.log(`${file}: ${count} changed blocks of ${changed.length}, largest pixel difference ${peak}`);
}
console.log(`${files.length} renders, ${total} changed blocks against ${ref}`);
