import { writeFileSync } from "node:fs";
import path from "node:path";
import { cellKey } from "../../src/puzzles/_shared/cell-grid/navigation";
import { deriveAnswer, deriveNumbers, deriveRuns } from "../../src/puzzles/crossword/derive";
import { crosswordModule } from "../../src/puzzles/crossword/module";
import type { Content } from "../../src/puzzles/crossword/schema";
import { measureGrid } from "../../src/puzzles/crossword/standards";
import { loadContentFiles } from "../content-files";

const SHEET = "content/crossword/DAILIES-REVIEW.md";

const gridText = ({ rows, cols, cells }: Pick<Content, "rows" | "cols" | "cells">) => {
  const letters = new Map(cells.map(({ row, col, letter }) => [cellKey(row, col), letter]));
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => letters.get(cellKey(row, col)) ?? "#").join(" "),
  ).join("\n");
};

function section(date: string, title: string, difficulty: number, content: Content) {
  const runs = deriveRuns(content.cells);
  const numbers = deriveNumbers(runs);
  const { entries, checkedRatio } = measureGrid(content);
  const lines = (direction: "across" | "down") =>
    runs
      .filter((run) => run.direction === direction)
      .map((run) => {
        const clue = content.clues.find(
          (c) => c.direction === run.direction && c.row === run.row && c.col === run.col,
        );
        const number = numbers.get(cellKey(run.row, run.col));
        const answer = deriveAnswer(content.cells, run);
        return `- ${number}. ${clue?.clueText ?? ""} (${clue?.segments.join(",")}): **${answer}**`;
      });
  return [
    `## ${date}: ${title}`,
    "",
    `Difficulty ${difficulty}, ${entries} entries, ${Math.round(checkedRatio * 100)}% of letters checked.`,
    "",
    "```",
    gridText(content),
    "```",
    "",
    "Across",
    "",
    ...lines("across"),
    "",
    "Down",
    "",
    ...lines("down"),
    "",
  ].join("\n");
}

const { files } = await loadContentFiles({ crossword: crosswordModule }, path.resolve("content"));
const dailies = files
  .filter(({ meta }) => meta.daily)
  .sort((a, b) => (a.meta.daily ?? "").localeCompare(b.meta.daily ?? ""));

const head = [
  "# Daily Mini review sheet (T206, T207)",
  "",
  `${dailies.length} authored Minis (T206: the first 30, T207: the rest of the year), one section each: the date it goes live, its name, the grid with blocks as #, and every clue with its answer in bold. To change one, edit \`content/crossword/<slug>.ts\` (the slug is the title in lower case with hyphens) and run \`pnpm puzzles:verify\`; this sheet is rebuilt with \`pnpm tsx --conditions react-server --env-file-if-exists=.env.local scripts/dev/crossword-review-sheet.mts\`.`,
  "",
].join("\n");

writeFileSync(
  path.resolve(SHEET),
  [
    head,
    ...dailies.map(({ meta, content }) =>
      section(
        meta.daily ?? "",
        meta.title,
        meta.difficulty ?? 0,
        crosswordModule.schema.contentSchema.parse(content),
      ),
    ),
  ].join("\n"),
);
console.log(`${dailies.length} sections written to ${SHEET}`);
