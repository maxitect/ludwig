import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-lno5x",
  title: "Daily 2027-10-27",
  difficulty: 4,
  sourceNote: "Lichess puzzle LnO5X",
  daily: "2027-10-27",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1b5/pp3R2/3b2k1/6N1/1Pn2PPP/P7/2P5/6K1 w - - 0 1",
} satisfies ContentFile;
