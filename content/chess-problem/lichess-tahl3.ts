import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-tahl3",
  title: "Daily 2027-01-07",
  difficulty: 1,
  sourceNote: "Lichess puzzle Tahl3",
  daily: "2027-01-07",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "rn3rk1/b5p1/p3p2p/1p6/1Pp3Q1/P6P/1BPq1PP1/R4RK1 w - - 0 1",
} satisfies ContentFile;
