import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-0h77i",
  title: "Daily 2027-09-17",
  difficulty: 4,
  sourceNote: "Lichess puzzle 0H77I",
  daily: "2027-09-17",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2r3k1/1p4p1/4prQ1/p2p4/3q4/PP1B1P2/2P2P2/1K5R w - - 0 1",
} satisfies ContentFile;
