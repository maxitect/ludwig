import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-yizol",
  title: "Daily 2027-04-25",
  difficulty: 4,
  sourceNote: "Lichess puzzle YIzol",
  daily: "2027-04-25",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r6r/1b3pk1/1q2p1p1/pp3P2/5n1Q/5P1R/PP5P/6RK w - - 0 1",
} satisfies ContentFile;
