import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ewh2j",
  title: "Daily 2027-11-04",
  difficulty: 2,
  sourceNote: "Lichess puzzle ewH2J",
  daily: "2027-11-04",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1b2r1k/p1p2p2/1p1p1R1p/2b3p1/8/P2Q2P1/1P4PP/7K w - - 0 1",
} satisfies ContentFile;
