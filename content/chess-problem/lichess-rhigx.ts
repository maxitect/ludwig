import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-rhigx",
  title: "Daily 2027-05-13",
  difficulty: 2,
  sourceNote: "Lichess puzzle RHIGX",
  daily: "2027-05-13",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r2n1rk1/1pq3pp/8/p1b1p1N1/2Ppn3/PP5Q/5PPP/R1B1R1K1 w - - 0 1",
} satisfies ContentFile;
