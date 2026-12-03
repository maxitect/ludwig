import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { Worker } from "node:worker_threads";
import { DAILY_REPEAT_DAYS } from "../audit-words";
import { loadContentFiles } from "../content-files";
import { contentSchema as anagramContent } from "../../src/puzzles/anagram/schema";
import { contentSchema as crosswordContent } from "../../src/puzzles/crossword/schema";
import { gridWords } from "../../src/puzzles/crossword/standards";
import { registry } from "../../src/puzzles/registry";
import { addDays } from "../../src/utils/london-time";
import { entriesOf, fillMini, formatMiniFile, parseWordList } from "./fill-crossword";

const ANAGRAM_WINDOW_DAYS = 7;
const SHORT_LENGTH = 3;
const MAX_SHORT_USES = 3;
const SEED_STEP = 1000;
const PATTERNS_PER_SEED = 20;
const PATTERN_WINDOW_DAYS = 14;

/** Difficulty from how many entries come from SCOWL size 20 rather than size 10. */
const difficultyOf = (fromSize20: number) => (fromSize20 <= 8 ? 1 : fromSize20 <= 12 ? 2 : 3);

const { values } = parseArgs({
  options: {
    from: { type: "string" },
    count: { type: "string" },
    seed: { type: "string", default: "2700" },
    out: { type: "string", default: ".verification/dailies" },
    workers: { type: "string", default: "6" },
    tries: { type: "string", default: "40" },
  },
});
if (!values.from || !values.count) {
  console.error(
    "usage: tsx --conditions react-server --env-file-if-exists=.env.local scripts/dev/fill-dailies.mts --from <YYYY-MM-DD> --count <n> [--seed <base>] [--out <dir>]",
  );
  process.exit(1);
}

const words = parseWordList(readFileSync(path.resolve("content/crossword-words.txt"), "utf8"));
const level = new Map(words.map(({ word, level }) => [word, level]));
const { files } = await loadContentFiles(registry, path.resolve("content"));
const patternOf = (cells: { row: number; col: number }[]) =>
  cells
    .map(({ row, col }) => `${row},${col}`)
    .sort()
    .join(";");
const crosswords = files
  .filter(({ typeKey }) => typeKey === "crossword")
  .map(({ meta, content }) => {
    const { cells } = crosswordContent.parse(content);
    return { daily: meta.daily, answers: gridWords(cells), pattern: patternOf(cells) };
  });
const curated = crosswords.filter(({ daily }) => !daily).flatMap(({ answers }) => answers);
const dailies = crosswords.flatMap(({ daily, answers, pattern }) =>
  daily ? [{ daily, answers, pattern }] : [],
);
const anagrams = files
  .filter(({ typeKey }) => typeKey === "anagram")
  .flatMap(({ meta, content }) =>
    meta.daily
      ? [
          {
            daily: meta.daily,
            answer: anagramContent.parse(content).answer.toUpperCase().replace(/[^A-Z]/g, ""),
          },
        ]
      : [],
  );

const within = (date: string, other: string, days: number) =>
  other >= addDays(date, -days) && other <= addDays(date, days);

type Filled = { seed: number; cells: ReturnType<typeof fillMini> | undefined };

/**
 * Several workers try the seeds of one date side by side. The lowest seed whose fill keeps the
 * block-pattern rule wins, so the result does not depend on which worker finishes first.
 */
function raceFill(base: number, date: string, avoid: Set<string>) {
  const workerFile = new URL("./fill-worker.mts", import.meta.url);
  const tries = Number(values.tries);
  return new Promise<{ seed: number; cells: NonNullable<Filled["cells"]> }>((resolve, reject) => {
    const workers = Array.from({ length: Math.min(Number(values.workers), tries) }, () => new Worker(workerFile));
    const results: (Filled["cells"] | null)[] = [];
    let next = 0;
    let lowest = 0;
    let settled = false;
    const finish = (done: () => void) => {
      if (settled) return;
      settled = true;
      for (const worker of workers) void worker.terminate();
      done();
    };
    const assign = (worker: Worker) => {
      if (next >= tries) return;
      worker.postMessage({
        seed: base + next++ * SEED_STEP,
        words,
        avoid: [...avoid],
        patterns: PATTERNS_PER_SEED,
      });
    };
    for (const worker of workers) {
      worker.on("error", (error) => finish(() => reject(error)));
      worker.on("message", ({ seed, cells }: Filled) => {
        const repeats =
          cells &&
          dailies.some(
            (other) =>
              within(date, other.daily, PATTERN_WINDOW_DAYS) && other.pattern === patternOf(cells),
          );
        results[(seed - base) / SEED_STEP] = cells && !repeats ? cells : null;
        while (results[lowest] === null) lowest++;
        const won = results[lowest];
        if (won) return finish(() => resolve({ seed: base + lowest * SEED_STEP, cells: won }));
        if (lowest >= tries) return finish(() => reject(new Error(`no fill for ${date}`)));
        assign(worker);
      });
      assign(worker);
    }
  });
}

mkdirSync(path.resolve(values.out), { recursive: true });
for (const name of readdirSync(path.resolve(values.out)).filter((file) => /^\d{4}-\d\d-\d\d\.ts$/.test(file))) {
  const { meta, content } = await import(path.resolve(values.out, name));
  if (dailies.some(({ daily }) => daily === meta.daily)) continue;
  const { cells } = crosswordContent.parse(content);
  dailies.push({ daily: meta.daily, answers: gridWords(cells), pattern: patternOf(cells) });
}
for (let day = 0; day < Number(values.count); day++) {
  const date = addDays(values.from, day);
  if (dailies.some(({ daily }) => daily === date)) {
    console.log(`${date} already has a daily crossword, skipped`);
    continue;
  }
  const near = dailies.filter(({ daily }) => within(date, daily, DAILY_REPEAT_DAYS));
  const shortUses = new Map<string, number>();
  for (const answer of near.flatMap(({ answers }) => answers)) {
    if (answer.length === SHORT_LENGTH) shortUses.set(answer, (shortUses.get(answer) ?? 0) + 1);
  }
  const avoid = new Set([
    ...curated,
    ...near.flatMap(({ answers }) => answers.filter((answer) => answer.length > SHORT_LENGTH)),
    ...[...shortUses].filter(([, uses]) => uses >= MAX_SHORT_USES).map(([answer]) => answer),
    ...anagrams
      .filter(({ daily }) => within(date, daily, ANAGRAM_WINDOW_DAYS))
      .map(({ answer }) => answer),
  ]);

  const { seed, cells } = await raceFill(Number(values.seed) + day, date, avoid);
  const answers = entriesOf(cells).map(({ answer }) => answer);
  dailies.push({ daily: date, answers, pattern: patternOf(cells) });
  const fromSize20 = answers.filter((answer) => level.get(answer) === 20).length;
  writeFileSync(
    path.resolve(values.out, `${date}.ts`),
    formatMiniFile({
      slug: `daily-${date}`,
      title: `Daily ${date}`,
      difficulty: difficultyOf(fromSize20),
      daily: date,
      cells,
      clues: new Map(),
    }),
  );
  console.log(`${date} seed ${seed} size20 ${fromSize20}: ${answers.join(" ")}`);
}
