import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-4eck0",
  title: "Daily 2027-08-21",
  difficulty: 2,
  sourceNote: "Lichess puzzle 4eCk0",
  daily: "2027-08-21",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "7r/p3bp2/1p2k3/2pRPNp1/4P2p/P4K1P/1P4P1/8 w - - 0 1",
} satisfies ContentFile;
