import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-fuloc",
  title: "Daily 2027-03-01",
  difficulty: 4,
  sourceNote: "Lichess puzzle fULoC",
  daily: "2027-03-01",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6Q1/2p3rr/1p1p2k1/3P1p1p/P1P4R/1P2p1P1/3q1P2/3n1RK1 w - - 0 1",
} satisfies ContentFile;
