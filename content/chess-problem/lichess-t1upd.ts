import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-t1upd",
  title: "Daily 2027-08-14",
  difficulty: 5,
  sourceNote: "Lichess puzzle t1upD",
  daily: "2027-08-14",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2qk3/ppp1npp1/1bnp2P1/4p1N1/2B1P3/2NPB3/PPPQKP2/r7 w q - 0 1",
} satisfies ContentFile;
