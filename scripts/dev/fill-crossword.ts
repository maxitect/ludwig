import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { cellKey } from "../../src/puzzles/_shared/cell-grid/navigation";
import { deriveRuns, runCells } from "../../src/puzzles/crossword/derive";
import type { Content } from "../../src/puzzles/crossword/schema";
import { GRID_STANDARDS, measureGrid, sharesRoot } from "../../src/puzzles/crossword/standards";
import { formatContent } from "../format-content";

const SIZE = 11;
const MAX_ENTRY = 9;
const MIN_ENTRY = GRID_STANDARDS.minEntryLength;
const MIN_CHECKED = 0.62;
const MIN_ENTRIES = 22;
const MAX_ENTRIES = 30;
const MAX_INFLECTED = 4;
const NODE_LIMIT = 40_000;
const ATTEMPTS = 200;
const COMMON_LEVEL = 10;

export type ListedWord = { word: string; level: number; inflected: boolean };

type Rng = () => number;

function mulberry32(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A 32-bit FNV-1a hash, so a word's place in the shuffle depends on the seed and the word alone, not on the rest of the list. */
function hashOf(text: string) {
  let hash = 0x811c9dc5;
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  return hash >>> 0;
}

/** Reads `content/crossword-words.txt`: `word level` per line, `#` lines are the header. */
export function parseWordList(text: string): ListedWord[] {
  const entries = text
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const [word, level] = line.split(" ");
      return { word: word.toUpperCase(), level: Number(level) };
    });
  const known = new Set(entries.map(({ word }) => word));
  const isInflection = (word: string) =>
    (word.endsWith("S") && known.has(word.slice(0, -1))) ||
    (word.endsWith("ED") && (known.has(word.slice(0, -2)) || known.has(word.slice(0, -1)))) ||
    (word.endsWith("ING") &&
      (known.has(word.slice(0, -3)) || known.has(`${word.slice(0, -3)}E`)));
  return entries.map((entry) => ({ ...entry, inflected: isInflection(entry.word) }));
}

type Pattern = boolean[][];

const partner = (index: number) => SIZE * SIZE - 1 - index;

function cellsOfPattern(white: Pattern) {
  return white.flatMap((line, row) =>
    line.flatMap((open, col) => (open ? [{ row, col, letter: "" }] : [])),
  );
}

function violations(white: Pattern) {
  const cells = cellsOfPattern(white);
  const runs = deriveRuns(cells);
  const { counts, checkedRatio } = measureGrid({ rows: SIZE, cols: SIZE, cells });
  let score = 0;
  for (const { length } of runs) {
    if (length < MIN_ENTRY) score += 3;
    if (length > MAX_ENTRY) score += length - MAX_ENTRY;
  }
  if (runs.length < MIN_ENTRIES) score += MIN_ENTRIES - runs.length;
  if (runs.length > MAX_ENTRIES) score += runs.length - MAX_ENTRIES;
  if (checkedRatio < MIN_CHECKED) score += Math.ceil((MIN_CHECKED - checkedRatio) * 100);
  score += cells.filter(({ row, col }) => !counts.has(cellKey(row, col))).length * 3;
  const seen = new Set([cellKey(cells[0].row, cells[0].col)]);
  const queue = [cells[0]];
  for (const { row, col } of queue) {
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = cellKey(row + dr, col + dc);
      if (!seen.has(key) && white[row + dr]?.[col + dc]) {
        seen.add(key);
        queue.push({ row: row + dr, col: col + dc, letter: "" });
      }
    }
  }
  return score + (cells.length - seen.size) * 3;
}

/** A half-turn symmetric pattern of blocks that meets the Mini standard, found by random flips from `rng`. */
function randomPattern(rng: Rng) {
  const half = (SIZE * SIZE - 1) / 2;
  for (;;) {
    const white: Pattern = Array.from({ length: SIZE }, () => Array(SIZE).fill(true));
    const flip = (index: number) => {
      for (const at of [index, partner(index)]) {
        const row = Math.floor(at / SIZE);
        white[row][at % SIZE] = !white[row][at % SIZE];
      }
    };
    for (let index = 0; index < half; index++) if (rng() < 0.12) flip(index);
    let score = violations(white);
    for (let step = 0; step < 600 && score > 0; step++) {
      const index = Math.floor(rng() * half);
      flip(index);
      const next = violations(white);
      if (next <= score) score = next;
      else flip(index);
    }
    if (score === 0) return white;
  }
}

type Slot = { cells: { row: number; col: number }[]; crossings: { slot: number; at: number; there: number }[] };

function slotsOf(white: Pattern) {
  const runs = deriveRuns(cellsOfPattern(white));
  const slots: Slot[] = runs.map((run) => ({ cells: runCells(run), crossings: [] }));
  const where = new Map<string, { slot: number; at: number }[]>();
  slots.forEach(({ cells }, slot) =>
    cells.forEach(({ row, col }, at) => {
      const key = cellKey(row, col);
      where.set(key, [...(where.get(key) ?? []), { slot, at }]);
    }),
  );
  for (const [first, second] of [...where.values()].filter((pair) => pair.length === 2)) {
    slots[first.slot].crossings.push({ slot: second.slot, at: first.at, there: second.at });
    slots[second.slot].crossings.push({ slot: first.slot, at: second.at, there: first.at });
  }
  return slots;
}

/** Tries to fill the pattern with listed words, capped at `NODE_LIMIT` search nodes. */
function fillPattern(white: Pattern, words: ListedWord[], avoid: Set<string>, salt: number) {
  const slots = slotsOf(white);
  const byLength = new Map<number, number[]>();
  words.forEach(({ word }, index) => {
    if (avoid.has(word)) return;
    byLength.set(word.length, [...(byLength.get(word.length) ?? []), index]);
  });
  const weight = ({ level, inflected }: ListedWord) =>
    (level <= COMMON_LEVEL ? 8 : 1) * (inflected ? 0.15 : 1);
  const order = new Map<number, number>();
  words.forEach((entry, index) =>
    order.set(index, -Math.log(1 - mulberry32(hashOf(`${salt}${entry.word}`))()) / weight(entry)),
  );

  const chosen: (number | undefined)[] = slots.map(() => undefined);
  let nodes = 0;
  let inflected = 0;

  const clashes = (word: string, slot: number) =>
    chosen.some((other, index) => {
      if (other === undefined || index === slot) return false;
      const used = words[other].word;
      return used.startsWith(word) || word.startsWith(used) || sharesRoot(used, word);
    });

  const search = (domains: number[][]): boolean => {
    if (++nodes > NODE_LIMIT) return false;
    let pick = -1;
    for (let slot = 0; slot < slots.length; slot++) {
      if (chosen[slot] !== undefined) continue;
      if (pick === -1 || domains[slot].length < domains[pick].length) pick = slot;
    }
    if (pick === -1) return true;
    const candidates = domains[pick]
      .filter((index) => !clashes(words[index].word, pick))
      .sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
    for (const index of candidates) {
      const entry = words[index];
      if (entry.inflected && inflected >= MAX_INFLECTED) continue;
      const next = domains.map((domain) => domain);
      let alive = true;
      for (const { slot, at, there } of slots[pick].crossings) {
        if (chosen[slot] !== undefined) continue;
        next[slot] = domains[slot].filter((i) => words[i].word[there] === entry.word[at]);
        if (!next[slot].length) {
          alive = false;
          break;
        }
      }
      if (!alive) continue;
      chosen[pick] = index;
      if (entry.inflected) inflected++;
      if (search(next)) return true;
      if (entry.inflected) inflected--;
      chosen[pick] = undefined;
      if (nodes > NODE_LIMIT) return false;
    }
    return false;
  };

  const domains = slots.map(({ cells }) => byLength.get(cells.length) ?? []);
  if (!search(domains)) return undefined;
  const letters = new Map<string, string>();
  slots.forEach(({ cells }, slot) =>
    cells.forEach(({ row, col }, at) =>
      letters.set(cellKey(row, col), words[chosen[slot] ?? 0].word[at]),
    ),
  );
  return letters;
}

/**
 * A Mini grid from a seed: the same seed, list and avoid set always give the same grid.
 * `avoid` holds the words the grid must not use.
 */
export function fillMini(
  seed: number,
  words: ListedWord[],
  avoid: Set<string> = new Set(),
  attempts = ATTEMPTS,
) {
  const rng = mulberry32(seed);
  for (let attempt = 0; attempt < attempts; attempt++) {
    const white = randomPattern(rng);
    const letters = fillPattern(white, words, avoid, seed);
    if (letters) {
      return cellsOfPattern(white).map(({ row, col }) => ({
        row,
        col,
        letter: letters.get(cellKey(row, col)) ?? "",
      }));
    }
  }
  throw new Error(`no fill for seed ${seed} in ${attempts} patterns`);
}

/** The clue slots of a filled grid, in clue order, each with its answer. */
export function entriesOf(cells: Content["cells"]) {
  const at = new Map(cells.map(({ row, col, letter }) => [cellKey(row, col), letter]));
  return deriveRuns(cells).map((run) => ({
    ...run,
    answer: runCells(run)
      .map(({ row, col }) => at.get(cellKey(row, col)))
      .join(""),
  }));
}

/** A grid's clue list, with the clue text of each answer taken from `clues` (empty when it has none). */
export function cluesOf(cells: Content["cells"], clues: Map<string, string> = new Map()) {
  return entriesOf(cells).map(({ direction, row, col, length, answer }) => ({
    direction,
    row,
    col,
    clueText: clues.get(answer) ?? "",
    segments: [length],
  }));
}

/** `ANSWER: clue` per line. */
export function parseClues(text: string) {
  return new Map(
    text
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => {
        const split = line.indexOf(":");
        return [line.slice(0, split).trim().toUpperCase(), line.slice(split + 1).trim()] as const;
      }),
  );
}

type FileOptions = {
  slug: string;
  title: string;
  difficulty: number;
  daily: string;
  cells: Content["cells"];
  clues: Map<string, string>;
};

export function formatMiniFile({ slug, title, difficulty, daily, cells, clues }: FileOptions) {
  const content = { style: "mini", rows: SIZE, cols: SIZE, cells, clues: cluesOf(cells, clues) };
  return `import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/crossword/schema";

export const meta = {
  slug: ${JSON.stringify(slug)},
  title: ${JSON.stringify(title)},
  difficulty: ${difficulty},
  daily: ${JSON.stringify(daily)},
} satisfies ContentMeta;

${formatContent(content).replace(/\n};$/, "\n} satisfies Content;")}
`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { values } = parseArgs({
    options: {
      seed: { type: "string" },
      slug: { type: "string" },
      title: { type: "string" },
      difficulty: { type: "string", default: "2" },
      daily: { type: "string" },
      avoid: { type: "string", default: "" },
      clues: { type: "string" },
      out: { type: "string" },
    },
  });
  const usage =
    "usage: tsx scripts/dev/fill-crossword.ts --seed <n> --slug <slug> --title <title> --daily <YYYY-MM-DD> [--difficulty <1-3>] [--avoid <WORD,WORD>] [--clues <file>] [--out <file>]";
  if (!values.seed || !values.slug || !values.title || !values.daily) {
    console.error(usage);
    process.exit(1);
  }
  const words = parseWordList(readFileSync(path.resolve("content/crossword-words.txt"), "utf8"));
  const avoid = new Set(values.avoid.split(",").filter(Boolean));
  const cells = fillMini(Number(values.seed), words, avoid);
  const clues = values.clues
    ? parseClues(readFileSync(path.resolve(values.clues), "utf8"))
    : new Map<string, string>();
  const file = formatMiniFile({
    slug: values.slug,
    title: values.title,
    difficulty: Number(values.difficulty),
    daily: values.daily,
    cells,
    clues,
  });
  if (values.out) writeFileSync(path.resolve(values.out), file);
  else console.log(file);
  for (const { direction, row, col, length, answer } of entriesOf(cells)) {
    console.error(`${direction[0].toUpperCase()} r${row + 1}c${col + 1} (${length}) ${answer}`);
  }
}
