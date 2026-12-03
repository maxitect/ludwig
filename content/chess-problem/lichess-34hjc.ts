import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-34hjc",
  title: "Daily 2027-05-06",
  difficulty: 5,
  sourceNote: "Lichess puzzle 34HJc",
  daily: "2027-05-06",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6k1/p3pp1p/1p1p3P/3Pb2Q/4Pp2/1P1n1K2/P3N1P1/3q4 w - - 0 1",
} satisfies ContentFile;
