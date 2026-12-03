import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-uhfxn",
  title: "Daily 2027-11-22",
  difficulty: 5,
  sourceNote: "Lichess puzzle uHFxn",
  daily: "2027-11-22",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2Q5/p1b3p1/2kN3p/5p2/1P6/P2P1b2/B1P2P1K/q2q4 w - - 0 1",
} satisfies ContentFile;
