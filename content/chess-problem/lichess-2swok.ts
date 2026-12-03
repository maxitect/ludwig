import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-2swok",
  title: "Daily 2027-10-23",
  difficulty: 5,
  sourceNote: "Lichess puzzle 2SWOK",
  daily: "2027-10-23",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2q5/p4p2/2p3kp/1rPp3N/5P1Q/6K1/P5P1/8 w - - 0 1",
} satisfies ContentFile;
