import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-if5gm",
  title: "Daily 2027-10-08",
  difficulty: 5,
  sourceNote: "Lichess puzzle if5gm",
  daily: "2027-10-08",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3R4/7r/2p2Qbk/p3P2p/6p1/2P1K1P1/P5qP/8 w - - 0 1",
} satisfies ContentFile;
