import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-wsriy",
  title: "Daily 2027-05-10",
  difficulty: 4,
  sourceNote: "Lichess puzzle wSriY",
  daily: "2027-05-10",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4Qb1k/6p1/5r1p/1p6/2ppB3/3P1R2/PP1q1P1P/1K6 w - - 0 1",
} satisfies ContentFile;
