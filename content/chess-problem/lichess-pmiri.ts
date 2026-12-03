import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-pmiri",
  title: "Daily 2027-02-16",
  difficulty: 1,
  sourceNote: "Lichess puzzle PMiri",
  daily: "2027-02-16",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r4qk1/1pp2p2/p1nnbp2/8/7Q/3B4/PPP2PPP/1K1R3R w - - 0 1",
} satisfies ContentFile;
