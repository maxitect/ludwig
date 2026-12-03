import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-mfnyh",
  title: "Daily 2027-08-13",
  difficulty: 4,
  sourceNote: "Lichess puzzle MFNYH",
  daily: "2027-08-13",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1b2r1k/1p1pNpp1/p1n4p/4qp2/3R4/PN2Q1P1/1PP3P1/2K4R w - - 0 1",
} satisfies ContentFile;
