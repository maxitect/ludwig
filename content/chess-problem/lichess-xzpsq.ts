import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-xzpsq",
  title: "Daily 2027-04-17",
  difficulty: 1,
  sourceNote: "Lichess puzzle xZpSq",
  daily: "2027-04-17",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "8/1p1R2pk/2p4p/3r1q1P/3Q4/p7/r4PP1/5RK1 w - - 0 1",
} satisfies ContentFile;
