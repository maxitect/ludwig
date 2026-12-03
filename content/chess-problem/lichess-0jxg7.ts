import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-0jxg7",
  title: "Daily 2027-05-07",
  difficulty: 1,
  sourceNote: "Lichess puzzle 0jXG7",
  daily: "2027-05-07",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "2kr3r/ppp2p2/3P3p/6p1/1P2n3/P3Pq2/2Q2P2/R1B2RK1 w - - 0 1",
} satisfies ContentFile;
