import type { ContentMeta } from "../../scripts/content-files";
import { stepPublishedAt } from "../../src/config/trail";
import type { Content } from "../../src/puzzles/gear-train/schema";

export const meta = {
  slug: "the-hall-clock",
  title: "The Hall Clock",
  difficulty: 3,
  sourceNote: "Original puzzle by the Ludwig authors.",
  publishedAt: stepPublishedAt(4),
  volume: "the-snowed-in-case",
  volumePosition: 4,
} satisfies ContentMeta;

export const content = {
  rows: 12,
  cols: 11,
  targetClockwise: true,
  driver: { row: 2, col: 1, teeth: 8 },
  target: { row: 10, col: 9, teeth: 8 },
  bolts: [
    { row: 5, col: 4 },
    { row: 8, col: 4 },
  ],
  inventory: [
    { teeth: 8, count: 2 },
    { teeth: 16, count: 1 },
    { teeth: 24, count: 1 },
  ],
  solution: [
    { row: 2, col: 4, teeth: 16 },
    { row: 6, col: 7, teeth: 24 },
    { row: 10, col: 7, teeth: 8 },
  ],
} satisfies Content;
