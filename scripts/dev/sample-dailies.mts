import path from "node:path";
import { parseArgs } from "node:util";
import { loadContentFiles } from "../content-files";
import { registry } from "../../src/puzzles/registry";

const { values } = parseArgs({
  options: {
    from: { type: "string" },
    seed: { type: "string", default: "207" },
    count: { type: "string", default: "20" },
  },
});
if (!values.from) {
  console.error(
    "usage: tsx --conditions react-server --env-file-if-exists=.env.local scripts/dev/sample-dailies.mts --from <YYYY-MM-DD> [--seed <n>] [--count <n>]",
  );
  process.exit(1);
}
const from = values.from;

let state = Number(values.seed) >>> 0;
const random = () => {
  state = (state + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const { files } = await loadContentFiles(registry, path.resolve("content"));
const pool = files
  .filter(({ typeKey, meta }) => typeKey === "crossword" && meta.daily && meta.daily >= from)
  .sort((a, b) => (a.meta.daily ?? "").localeCompare(b.meta.daily ?? ""));
const picked: typeof pool = [];
while (picked.length < Number(values.count) && pool.length) {
  picked.push(...pool.splice(Math.floor(random() * pool.length), 1));
}
picked.sort((a, b) => (a.meta.daily ?? "").localeCompare(b.meta.daily ?? ""));
for (const { meta } of picked) console.log(`${meta.daily} ${meta.slug} ${meta.title}`);
