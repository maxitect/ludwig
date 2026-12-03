import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-msvd6",
  title: "Daily 2027-09-10",
  difficulty: 2,
  sourceNote: "Lichess puzzle mSVD6",
  daily: "2027-09-10",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r1b1k2r/pp1pnpp1/3p3p/3N1q2/3p4/3P2P1/PPP1Q1BP/R2K4 w kq - 0 1",
} satisfies ContentFile;
