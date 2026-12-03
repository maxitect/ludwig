import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-l5cij",
  title: "Daily 2027-08-29",
  difficulty: 5,
  sourceNote: "Lichess puzzle l5CIj",
  daily: "2027-08-29",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3rk3/r4p2/P2Q1R2/1P2P2p/8/3pb3/2q3PP/5R1K w - - 0 1",
} satisfies ContentFile;
