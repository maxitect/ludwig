import { readdirSync } from "node:fs";
import path from "node:path";
import { tsImport } from "tsx/esm/api";
import type { ContentMeta } from "../../scripts/content-files";
import type { Content as AnagramContent } from "../../src/puzzles/anagram/schema";
import type { Content as CrosswordContent } from "../../src/puzzles/crossword/schema";
import type { Content as GearTrainContent } from "../../src/puzzles/gear-train/schema";
import type { Content as GearContent } from "../../src/puzzles/gears/schema";
import type { Content as LogicGridContent } from "../../src/puzzles/logic-grid/schema";
import { fromFen } from "../../src/puzzles/_shared/chess-fen";
import { londonMidnight } from "../../src/utils/london-time";
import type { ContentFile as ReverseChessContent } from "../../src/puzzles/reverse-chess/schema";
import { solve as solveFutoshiki } from "../../src/puzzles/futoshiki/engine";
import type { Content as FutoshikiContent } from "../../src/puzzles/futoshiki/schema";
import type { Content as KakuroContent } from "../../src/puzzles/kakuro/schema";
import { solve } from "../../src/puzzles/sudoku/engine";
import type { Content as SudokuContent } from "../../src/puzzles/sudoku/schema";

type ContentFile<T> = { meta: ContentMeta; content: T };

const contentDir = path.resolve(__dirname, "../../content");

/** One tsx loader per worker. Content files import through the `@/` alias, which Playwright's own loader fails to resolve on Node 25; tsx resolves it on every Node version. */
const loader: Promise<typeof import("./import-content")> = tsImport(
  "./import-content.ts",
  __filename,
);

/**
 * The published puzzles of a type, curated first: a daily counts once its London midnight has passed, but sorts after
 * every curated puzzle, so a caller taking the first one gets the same curated puzzle whatever the date.
 */
async function loadPublished<T>(typeKey: string) {
  const dir = path.join(contentDir, typeKey);
  const names = readdirSync(dir).filter((name) => name.endsWith(".ts"));
  const { importContent } = await loader;
  const files = await Promise.all(
    names.map(
      (name) => importContent(path.join(dir, name)) as Promise<ContentFile<T>>,
    ),
  );
  const now = new Date();
  const release = ({ publishedAt, daily }: ContentMeta) =>
    daily ? londonMidnight(daily) : publishedAt;
  return files
    .filter(({ meta }) => {
      const at = release(meta);
      return at && at <= now && !meta.hidden;
    })
    .sort((a, b) => Number(!!a.meta.daily) - Number(!!b.meta.daily));
}

/** A hidden puzzle (published, listed nowhere, reached from the Desk), by type and slug, with its content. */
export async function hiddenPuzzle<T>(typeKey: string, slug: string) {
  const { importContent } = await loader;
  const file = (await importContent(path.join(contentDir, typeKey, `${slug}.ts`))) as ContentFile<T>;
  if (!file.meta.hidden) throw new Error(`${typeKey}/${slug} is not hidden`);
  return { typeKey, slug, title: file.meta.title, content: file.content };
}

/** The first listed puzzle of any type, for route-level checks that need only a valid solve URL. */
export async function firstPublishedSlug(typeKey: string) {
  const [first] = await loadPublished<unknown>(typeKey);
  if (!first) throw new Error(`No published puzzle in content/${typeKey}`);
  return first.meta.slug;
}

/** Any published anagram; the answer comes straight from its content file. */
export async function anagramPuzzle() {
  const [first] = await loadPublished<AnagramContent>("anagram");
  if (!first) throw new Error("No published anagram in content/anagram");
  return {
    typeKey: "anagram",
    slug: first.meta.slug,
    title: first.meta.title,
    letters: first.content.answer.replace(/[^a-z]/gi, "").toLowerCase(),
  };
}

/** Any published classic sudoku; its solution is solved from the givens in its content file. */
export async function sudokuPuzzle() {
  const first = (await loadPublished<SudokuContent>("sudoku")).find(
    ({ content }) => !content.regions,
  );
  if (!first) throw new Error("No published classic sudoku in content/sudoku");
  const solution = solve(first.content.givens);
  if (!solution) throw new Error(`Sudoku ${first.meta.slug} has no solution`);
  return {
    typeKey: "sudoku",
    slug: first.meta.slug,
    title: first.meta.title,
    givens: first.content.givens,
    solution,
  };
}

/** Any published futoshiki; its solution is solved from the puzzle in its content file. */
export async function futoshikiPuzzle() {
  const [first] = await loadPublished<FutoshikiContent>("futoshiki");
  if (!first) throw new Error("No published futoshiki in content/futoshiki");
  const solution = solveFutoshiki(first.content);
  if (!solution) throw new Error(`Futoshiki ${first.meta.slug} has no solution`);
  return {
    typeKey: "futoshiki",
    slug: first.meta.slug,
    title: first.meta.title,
    ...first.content,
    solution,
  };
}

/** Any published kakuro, with the digit of every white cell from its content file. */
export async function kakuroPuzzle() {
  const [first] = await loadPublished<KakuroContent>("kakuro");
  if (!first) throw new Error("No published kakuro in content/kakuro");
  return {
    typeKey: "kakuro",
    slug: first.meta.slug,
    title: first.meta.title,
    ...first.content,
  };
}

/** Any published quick crossword, with its solution cells from the content file. */
export async function quickCrosswordPuzzle() {
  const all = await loadPublished<CrosswordContent>("crossword");
  const quick = all.find(({ content }) => content.style === "quick");
  if (!quick)
    throw new Error("No published quick crossword in content/crossword");
  return {
    typeKey: "crossword",
    slug: quick.meta.slug,
    title: quick.meta.title,
    cells: quick.content.cells,
  };
}

/** A published crossword by slug, with its solution cells from the content file. */
export async function crosswordBySlug(slug: string) {
  const all = await loadPublished<CrosswordContent>("crossword");
  const found = all.find(({ meta }) => meta.slug === slug);
  if (!found) throw new Error(`No published crossword ${slug}`);
  return {
    typeKey: "crossword",
    slug,
    title: found.meta.title,
    cells: found.content.cells,
  };
}

/** The largest published cryptic crossword, with its entry count. */
export async function largestCrypticCrosswordPuzzle() {
  const all = await loadPublished<CrosswordContent>("crossword");
  const [largest] = all
    .filter(({ content }) => content.style === "cryptic")
    .sort(
      (a, b) => b.content.rows * b.content.cols - a.content.rows * a.content.cols,
    );
  if (!largest) {
    throw new Error("No published cryptic crossword in content/crossword");
  }
  return {
    typeKey: "crossword",
    slug: largest.meta.slug,
    title: largest.meta.title,
    entries: largest.content.clues.length,
  };
}

/** Any published Mode A reverse chess puzzle whose last move captured a piece and promoted nothing. */
export async function uncapturePuzzle() {
  const all = await loadPublished<ReverseChessContent>("reverse-chess");
  const found = all.find(
    ({ content }) =>
      content.mode === "last_move" &&
      content.solutionPlies[0].uncapture &&
      !content.solutionPlies[0].unpromote,
  );
  const ply = found?.content.solutionPlies[0];
  if (!found || !ply?.uncapture) {
    throw new Error("No published uncapture puzzle in content/reverse-chess");
  }
  return {
    typeKey: "reverse-chess",
    slug: found.meta.slug,
    title: found.meta.title,
    sideToMove: fromFen(found.content.fen).sideToMove,
    from: `${ply.fromFile}${ply.fromRank}`,
    to: `${ply.toFile}${ply.toRank}`,
    uncapture: ply.uncapture,
  };
}

function gearSolution({ meta, content }: ContentFile<GearContent>) {
  const killer = content.gears.find(
    ({ label }) => label === content.solution.killerLabel,
  )!;
  return {
    typeKey: "gears",
    slug: meta.slug,
    title: meta.title,
    crank: content.solution.crank,
    convergence: content.solution.convergence,
    killer: `Gear ${killer.label}, ${killer.teeth} teeth`,
    swaps: content.solution.swaps,
  };
}

/** The easiest published curated gear diagram, plain or Fix the Diagram, with its solution from the content file. */
export async function gearPuzzle(fix: boolean) {
  const all = await loadPublished<GearContent>("gears");
  const found = all
    .filter(({ content }) => content.maxAdjustments > 0 === fix)
    .sort((a, b) => a.meta.difficulty - b.meta.difficulty)[0];
  if (!found) throw new Error("No published curated gear diagram");
  return gearSolution(found);
}

/** A published gear diagram by slug, with its solution from the content file. */
export async function gearPuzzleBySlug(slug: string) {
  const found = (await loadPublished<GearContent>("gears")).find(
    ({ meta }) => meta.slug === slug,
  );
  if (!found) throw new Error(`No published gear diagram ${slug}`);
  return gearSolution(found);
}

/** A published gear train by slug, with its board size and the cogs that solve it. */
export async function gearTrainBySlug(slug: string) {
  const found = (await loadPublished<GearTrainContent>("gear-train")).find(
    ({ meta }) => meta.slug === slug,
  );
  if (!found) throw new Error(`No published gear train ${slug}`);
  const { rows, cols, solution } = found.content;
  return { rows, cols, solution };
}

/** The published curated gear diagram with the most gears. */
export async function largestGearPuzzle() {
  const all = await loadPublished<GearContent>("gears");
  const found = all.sort(
    (a, b) => b.content.gears.length - a.content.gears.length,
  )[0];
  if (!found) throw new Error("No published curated gear diagram");
  return {
    typeKey: "gears",
    slug: found.meta.slug,
    gearCount: found.content.gears.length,
  };
}

/** A published logic grid, classic or the false-statement variant, with its households and false clue from the content file. */
export async function logicGridPuzzle(variant: boolean) {
  const all = await loadPublished<LogicGridContent>("logic-grid");
  const found = all
    .filter(({ content }) => content.clues.some((c) => c.isFalse) === variant)
    .sort((a, b) => a.meta.difficulty - b.meta.difficulty)[0];
  if (!found) throw new Error("No published logic grid of that kind");
  const { content } = found;
  return {
    typeKey: "logic-grid",
    slug: found.meta.slug,
    title: found.meta.title,
    brief: content.brief,
    households: content.solution,
    falseClue: content.clues.findIndex(({ isFalse }) => isFalse) + 1,
    liar: content.clues.find(({ isFalse }) => isFalse)?.speaker,
  };
}

/** The first `count` published anagrams from the content files, none of them a daily, so only a solve count can follow. */
export async function curatedAnagrams(count: number) {
  const files = (await loadPublished<AnagramContent>("anagram")).filter(({ meta }) => !meta.daily);
  if (files.length < count) throw new Error(`content/anagram holds fewer than ${count} published anagrams`);
  return files.slice(0, count).map((file) => ({
    typeKey: "anagram",
    slug: file.meta.slug,
    title: file.meta.title,
    letters: file.content.answer.replace(/[^a-z]/gi, "").toLowerCase(),
  }));
}
