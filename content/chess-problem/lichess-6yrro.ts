import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-6yrro",
  title: "Daily 2027-10-22",
  difficulty: 4,
  sourceNote: "Lichess puzzle 6yRRo",
  daily: "2027-10-22",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2r5/8/p3N2p/1p5k/8/PP1P2RP/1K1P4/7r w - - 0 1",
} satisfies ContentFile;
