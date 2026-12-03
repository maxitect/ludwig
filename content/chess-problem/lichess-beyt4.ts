import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-beyt4",
  title: "Daily 2027-10-25",
  difficulty: 2,
  sourceNote: "Lichess puzzle bEYT4",
  daily: "2027-10-25",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r5k1/pR3pp1/7p/2p5/5Q2/P5P1/P2n1P1P/4qBK1 w - - 0 1",
} satisfies ContentFile;
