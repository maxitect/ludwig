import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ncgmp",
  title: "Daily 2027-03-07",
  difficulty: 5,
  sourceNote: "Lichess puzzle NCgmP",
  daily: "2027-03-07",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1r6/5p2/2b2p1p/p2pkP2/PrPRp1P1/1p2P2P/1K6/3R4 w - - 0 1",
} satisfies ContentFile;
