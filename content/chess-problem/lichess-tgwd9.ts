import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-tgwd9",
  title: "Daily 2027-06-15",
  difficulty: 5,
  sourceNote: "Lichess puzzle Tgwd9",
  daily: "2027-06-15",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/1p1R2pp/1kp3b1/2N5/2p3P1/1P2rr2/PK5P/3R4 w - - 0 1",
} satisfies ContentFile;
