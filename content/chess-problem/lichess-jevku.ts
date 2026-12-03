import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-jevku",
  title: "Daily 2027-02-20",
  difficulty: 5,
  sourceNote: "Lichess puzzle jEvkU",
  daily: "2027-02-20",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1b1qrk1/pppn1p2/3p3p/4p1N1/2B1P1Q1/2P4P/PPP2PP1/R4nK1 w - - 0 1",
} satisfies ContentFile;
