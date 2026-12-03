import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-zmmgv",
  title: "Daily 2027-03-24",
  difficulty: 2,
  sourceNote: "Lichess puzzle ZMMGV",
  daily: "2027-03-24",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "4k3/1R6/4K2p/4Ppp1/8/4r3/8/8 w - - 0 1",
} satisfies ContentFile;
