import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-wbwuo",
  title: "Daily 2027-06-20",
  difficulty: 5,
  sourceNote: "Lichess puzzle wBWUO",
  daily: "2027-06-20",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3r3k/2Q1Np1p/1b2p1p1/P7/8/R1P4P/2rq2PK/5R2 w - - 0 1",
} satisfies ContentFile;
