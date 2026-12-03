import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-8rmuo",
  title: "Daily 2027-03-17",
  difficulty: 5,
  sourceNote: "Lichess puzzle 8RMuo",
  daily: "2027-03-17",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5k2/qr3pp1/p1QN1n1p/P7/4pP2/4P1PP/6K1/8 w - - 0 1",
} satisfies ContentFile;
