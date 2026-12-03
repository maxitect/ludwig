import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-hmrcb",
  title: "Daily 2027-07-13",
  difficulty: 3,
  sourceNote: "Lichess puzzle hmRCb",
  daily: "2027-07-13",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2kr1b1r/ppp2qp1/7p/3Nnp2/2P1nB2/3QP3/PP3PPP/R2R2K1 w - - 0 1",
} satisfies ContentFile;
