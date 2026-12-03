import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-xhgup",
  title: "Daily 2027-02-13",
  difficulty: 3,
  sourceNote: "Lichess puzzle XHGUp",
  daily: "2027-02-13",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5r2/pp2R1pk/6bp/6B1/1P1p2PQ/P3pq1P/5P2/6K1 w - - 0 1",
} satisfies ContentFile;
