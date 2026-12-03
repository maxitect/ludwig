import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-8ljpt",
  title: "Daily 2027-02-21",
  difficulty: 1,
  sourceNote: "Lichess puzzle 8LjpT",
  daily: "2027-02-21",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r1b2rk1/pppp1ppp/2n2q2/2b1p1N1/2B5/2PQ4/PPP2PPP/R1B1K2R w KQ - 0 1",
} satisfies ContentFile;
