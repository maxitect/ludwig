import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-gzi8g",
  title: "Daily 2027-07-26",
  difficulty: 1,
  sourceNote: "Lichess puzzle GzI8g",
  daily: "2027-07-26",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "6k1/1p3pp1/p3p2p/P1prQ3/2Nr1n1q/1P1P2RP/2P2PP1/R5K1 w - - 0 1",
} satisfies ContentFile;
