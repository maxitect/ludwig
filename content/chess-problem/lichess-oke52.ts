import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-oke52",
  title: "Daily 2027-02-23",
  difficulty: 3,
  sourceNote: "Lichess puzzle oKE52",
  daily: "2027-02-23",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1b3k1/1p1n1pp1/pqpN3p/8/3P3b/3B4/PPQ1r1PP/R4RK1 w - - 0 1",
} satisfies ContentFile;
