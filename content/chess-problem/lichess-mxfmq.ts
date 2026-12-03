import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-mxfmq",
  title: "Daily 2027-08-27",
  difficulty: 3,
  sourceNote: "Lichess puzzle mXFmQ",
  daily: "2027-08-27",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4k1r1/pBp1bpp1/4p3/8/2P4p/BP4P1/n4P1P/3R2K1 w - - 0 1",
} satisfies ContentFile;
