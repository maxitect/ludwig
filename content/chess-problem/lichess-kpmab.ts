import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-kpmab",
  title: "Daily 2027-06-08",
  difficulty: 3,
  sourceNote: "Lichess puzzle KPmab",
  daily: "2027-06-08",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1b3k1/1pp2ppp/p1q5/1Nb3P1/1n6/1B1p3P/PPp1r1NK/R1B2Q1R w - - 0 1",
} satisfies ContentFile;
