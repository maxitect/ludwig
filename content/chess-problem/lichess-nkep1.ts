import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-nkep1",
  title: "Daily 2027-04-22",
  difficulty: 1,
  sourceNote: "Lichess puzzle Nkep1",
  daily: "2027-04-22",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "1q5k/p3Q1p1/2r1B3/4P3/8/8/P4PP1/1r3RK1 w - - 0 1",
} satisfies ContentFile;
