import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-julwp",
  title: "Daily 2027-12-03",
  difficulty: 1,
  sourceNote: "Lichess puzzle JULWP",
  daily: "2027-12-03",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "3r1r1k/p1p1qp1p/1p3nRQ/3B4/7R/2p2P2/P1P2P1P/3K4 w - - 0 1",
} satisfies ContentFile;
