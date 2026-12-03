import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-swqet",
  title: "Daily 2027-03-19",
  difficulty: 2,
  sourceNote: "Lichess puzzle swqET",
  daily: "2027-03-19",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "rn1q3r/3bk1pp/2p2p2/1p2pP1Q/p2pPn2/P2P4/P1PB2PP/R4RK1 w - - 0 1",
} satisfies ContentFile;
