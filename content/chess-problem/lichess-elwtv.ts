import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-elwtv",
  title: "Daily 2027-06-27",
  difficulty: 2,
  sourceNote: "Lichess puzzle ELWTv",
  daily: "2027-06-27",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2qrbk1/1b1n1p2/p3pn1Q/1p1p2N1/3P4/2PB4/PP3PPP/R3RNK1 w - - 0 1",
} satisfies ContentFile;
