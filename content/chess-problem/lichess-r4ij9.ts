import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-r4ij9",
  title: "Daily 2027-09-18",
  difficulty: 5,
  sourceNote: "Lichess puzzle r4Ij9",
  daily: "2027-09-18",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2r2r1k/3n2Rp/p2pp2Q/1p5N/3Pb1p1/P1Nq4/1P6/K7 w - - 0 1",
} satisfies ContentFile;
