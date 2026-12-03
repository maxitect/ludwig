import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-qv4zo",
  title: "Daily 2027-01-04",
  difficulty: 3,
  sourceNote: "Lichess puzzle qv4ZO",
  daily: "2027-01-04",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6k1/1p3p1p/p1bb1np1/P7/2Q1q3/1B2N2P/1P3PP1/6K1 w - - 0 1",
} satisfies ContentFile;
