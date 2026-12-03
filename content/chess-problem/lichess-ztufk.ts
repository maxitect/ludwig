import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ztufk",
  title: "Daily 2027-10-13",
  difficulty: 5,
  sourceNote: "Lichess puzzle ZtUFK",
  daily: "2027-10-13",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1rbq2k1/6b1/p2p1rQ1/1p2p1N1/6n1/2P1P3/PP1N2P1/R3K2R w KQ - 0 1",
} satisfies ContentFile;
