import type { ContentMeta } from "../../scripts/content-files";
import { secondCasePublishedAt } from "../../src/config/second-case";
import type { Content } from "../../src/puzzles/cctv-maze/schema";

export const meta = {
  slug: "after-hours",
  title: "After Hours",
  difficulty: 3,
  publishedAt: secondCasePublishedAt(),
  hidden: { caseSlug: "the-missing-moon", casePosition: 3 },
} satisfies ContentMeta;

export const content = {
  brief: "The case room. Start: the workshop door. Exit: the orrery's case. The front hall door is the top right square.",
  rows: 7,
  cols: 8,
  startRow: 5,
  startCol: 0,
  exitRow: 2,
  exitCol: 4,
  walls: [
    { row: 1, col: 4, side: "north" },
    { row: 1, col: 5, side: "north" },
    { row: 1, col: 6, side: "north" },
    { row: 1, col: 7, side: "north" },
    { row: 2, col: 4, side: "north" },
    { row: 2, col: 6, side: "north" },
    { row: 2, col: 7, side: "north" },
    { row: 2, col: 7, side: "west" },
    { row: 3, col: 3, side: "north" },
    { row: 3, col: 4, side: "north" },
    { row: 3, col: 5, side: "north" },
    { row: 4, col: 4, side: "north" },
    { row: 4, col: 5, side: "north" },
    { row: 4, col: 6, side: "north" },
    { row: 5, col: 2, side: "north" },
    { row: 5, col: 3, side: "north" },
    { row: 5, col: 4, side: "north" },
  ],
  cameras: [
    { row: 5, col: 7, facing: "sw", fovDeg: 90, rangeCells: 4 },
    { row: 6, col: 1, facing: "e", fovDeg: 45, rangeCells: 3 },
    { row: 4, col: 0, facing: "ne", fovDeg: 60, rangeCells: 4 },
    { row: 1, col: 3, facing: "sw", fovDeg: 90, rangeCells: 2 },
  ],
} satisfies Content;
