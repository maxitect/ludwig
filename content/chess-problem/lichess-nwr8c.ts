import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-nwr8c",
  title: "Daily 2027-04-07",
  difficulty: 1,
  sourceNote: "Lichess puzzle Nwr8C",
  daily: "2027-04-07",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "rn1q1b1r/pp2p1p1/2p3kp/4Q3/3P2P1/8/PPP2P1P/R1B1K2R w KQ - 0 1",
} satisfies ContentFile;
