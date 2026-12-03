import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-g1oub",
  title: "Daily 2027-04-03",
  difficulty: 2,
  sourceNote: "Lichess puzzle G1oUb",
  daily: "2027-04-03",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "rn1q1rk1/ppp2ppp/2n1bb2/4p3/1PP2P2/P1NQ2P1/4N3/R1B1KB1R w KQ - 0 1",
} satisfies ContentFile;
