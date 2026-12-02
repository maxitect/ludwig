import type { ReactNode } from "react";
import { Preview as Crossword } from "@/puzzles/crossword/preview";
import { payloadSchema as crosswordPayload } from "@/puzzles/crossword/schema";
import { Preview as Gears } from "@/puzzles/gears/preview";
import { payloadSchema as gearsPayload } from "@/puzzles/gears/schema";
import { Preview as Nonogram } from "@/puzzles/nonogram/preview";
import { payloadSchema as nonogramPayload } from "@/puzzles/nonogram/schema";
import { Preview as ReverseChess } from "@/puzzles/reverse-chess/preview";
import { payloadSchema as reverseChessPayload } from "@/puzzles/reverse-chess/schema";
import { samplePayloads } from "@/puzzles/sample-payloads";
import { Preview as Sudoku } from "@/puzzles/sudoku/preview";
import { payloadSchema as sudokuPayload } from "@/puzzles/sudoku/schema";
import { Preview as WordSearch } from "@/puzzles/word-search/preview";
import { payloadSchema as wordSearchPayload } from "@/puzzles/word-search/schema";

export type Fixture = { key: string; title: string; preview: () => ReactNode };

/** The four kinds the ticket compares, then two more so a pile has six sheets. */
export const FIXTURES: readonly Fixture[] = [
  {
    key: "crossword",
    title: "Crossword",
    preview: () => (
      <Crossword payload={crosswordPayload.parse(samplePayloads.crossword)} />
    ),
  },
  {
    key: "sudoku",
    title: "Sudoku",
    preview: () => (
      <Sudoku payload={sudokuPayload.parse(samplePayloads.sudoku)} />
    ),
  },
  {
    key: "reverse-chess",
    title: "Reverse Chess",
    preview: () => (
      <ReverseChess
        payload={reverseChessPayload.parse(samplePayloads["reverse-chess"])}
      />
    ),
  },
  {
    key: "gears",
    title: "The Gear Puzzle",
    preview: () => (
      <Gears payload={gearsPayload.parse(samplePayloads.gears)} />
    ),
  },
  {
    key: "word-search",
    title: "Word Search",
    preview: () => (
      <WordSearch
        payload={wordSearchPayload.parse(samplePayloads["word-search"])}
      />
    ),
  },
  {
    key: "nonogram",
    title: "Nonogram",
    preview: () => (
      <Nonogram payload={nonogramPayload.parse(samplePayloads.nonogram)} />
    ),
  },
];
