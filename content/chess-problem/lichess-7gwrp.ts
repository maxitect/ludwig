import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-7gwrp",
  title: "Daily 2027-06-16",
  difficulty: 1,
  sourceNote: "Lichess puzzle 7GWrP",
  daily: "2027-06-16",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "8/4r2k/b1p1q1Rp/2p1N3/p2pPr2/P2P4/1PPN4/1K5R w - - 0 1",
} satisfies ContentFile;
