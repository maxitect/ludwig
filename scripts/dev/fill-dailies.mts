import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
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
const MAX_SHORT_USES = 2;
const SEED_STEP = 1000;
const SEED_TRIES = 6;

/** Difficulty from how many entries come from SCOWL size 20 rather than size 10. */
const difficultyOf = (fromSize20: number) => (fromSize20 <= 8 ? 1 : fromSize20 <= 12 ? 2 : 3);

const { values } = parseArgs({
  options: {
    from: { type: "string" },
    count: { type: "string" },
    seed: { type: "string", default: "2700" },
    out: { type: "string", default: ".verification/dailies" },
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
const crosswords = files
  .filter(({ typeKey }) => typeKey === "crossword")
  .map(({ meta, content }) => ({
    daily: meta.daily,
    answers: gridWords(crosswordContent.parse(content).cells),
  }));
const curated = crosswords.filter(({ daily }) => !daily).flatMap(({ answers }) => answers);
const dailies = crosswords.flatMap(({ daily, answers }) => (daily ? [{ daily, answers }] : []));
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

mkdirSync(path.resolve(values.out), { recursive: true });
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

  let seed = Number(values.seed) + day;
  let cells: ReturnType<typeof fillMini> | undefined;
  for (let tries = 0; !cells; tries++, seed += SEED_STEP) {
    try {
      cells = fillMini(seed, words, avoid);
    } catch (error) {
      if (tries === SEED_TRIES) throw error;
    }
  }
  seed -= SEED_STEP;
  const answers = entriesOf(cells).map(({ answer }) => answer);
  dailies.push({ daily: date, answers });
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
