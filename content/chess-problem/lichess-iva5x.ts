import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-iva5x",
  title: "Daily 2027-11-07",
  difficulty: 5,
  sourceNote: "Lichess puzzle iva5x",
  daily: "2027-11-07",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2r2k2/1p3p1p/p4QpP/8/3Bb3/P1P2P2/6PK/4q3 w - - 0 1",
} satisfies ContentFile;
