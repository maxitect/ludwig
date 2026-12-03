import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-maimn",
  title: "Daily 2027-10-19",
  difficulty: 1,
  sourceNote: "Lichess puzzle MaImn",
  daily: "2027-10-19",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r2q1r2/1bp1Nppk/p2p4/1p1P4/5P2/5R2/PPP3PP/R1n3K1 w - - 0 1",
} satisfies ContentFile;
