import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-hintk",
  title: "Daily 2027-06-09",
  difficulty: 4,
  sourceNote: "Lichess puzzle Hintk",
  daily: "2027-06-09",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1rb1R3/p1n4p/1pBk4/2pP2p1/2r5/2P5/P5PP/4R1K1 w - - 0 1",
} satisfies ContentFile;
