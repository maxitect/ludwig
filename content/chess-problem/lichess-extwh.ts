import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-extwh",
  title: "Daily 2027-01-21",
  difficulty: 5,
  sourceNote: "Lichess puzzle EXtwh",
  daily: "2027-01-21",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5k2/pp3pb1/2p2N2/6Q1/2P5/4p3/1P1rq1BK/8 w - - 0 1",
} satisfies ContentFile;
