import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-qkdbg",
  title: "Daily 2027-05-19",
  difficulty: 3,
  sourceNote: "Lichess puzzle QKDbg",
  daily: "2027-05-19",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5k2/R7/6K1/1r4B1/6r1/4P3/8/8 w - - 0 1",
} satisfies ContentFile;
