import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ctop5",
  title: "Daily 2027-05-03",
  difficulty: 2,
  sourceNote: "Lichess puzzle CToP5",
  daily: "2027-05-03",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r2q1bnr/1b1pk3/p3ppBp/1p1P2p1/1n6/4PNB1/PP3PPP/RN1QK2R w KQ - 0 1",
} satisfies ContentFile;
