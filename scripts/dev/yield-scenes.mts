import { appendFile } from "node:fs/promises";
import type { RoomType } from "../../src/puzzles/scene-difference/generate/layout";
import { generateScene } from "./judge-scene";
import { openStage } from "./scene-stage";

/**
 * Runs seeds `from` to `to` of a room type through the whole generator and appends a line of JSON a seed to `out`: what
 * the yield table in `docs/research/three-js-set-pieces.md` is counted from.
 * `pnpm tsx scripts/dev/yield-scenes.mts <type> <differences> <from> <to> <out> [baseUrl]`, against a dev server.
 */
const [room, count, from, to, out, base = "http://localhost:3000"] = process.argv.slice(2);
const stage = await openStage(base, { gpu: true });
for (let seed = Number(from); seed < Number(to); seed++) {
  const result = await generateScene(stage, `${room}-${seed}`, room as RoomType, String(seed), Number(count));
  const { rejected, data, renders } = result as typeof result & { rejected?: string };
  const turnedDown: Record<string, number> = {};
  for (const reason of data) {
    const kind = reason.replace(/\d+/g, "n").replace(/"[^"]*"/, "a change");
    turnedDown[kind] = (turnedDown[kind] ?? 0) + 1;
  }
  const passed = "generated" in result;
  await appendFile(out, `${JSON.stringify({ room, seed, rejected, turnedDown, renders, passed })}\n`);
}
await stage.close();
