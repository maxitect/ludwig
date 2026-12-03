import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-thfjq",
  title: "Daily 2027-05-18",
  difficulty: 2,
  sourceNote: "Lichess puzzle ThfJq",
  daily: "2027-05-18",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r4r2/pbq1bp2/1p2p2k/4P1p1/1n3Q2/P1PB1N2/5PP1/R2R2K1 w - - 0 1",
} satisfies ContentFile;
