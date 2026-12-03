import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-i4p1v",
  title: "Daily 2027-04-30",
  difficulty: 4,
  sourceNote: "Lichess puzzle i4p1v",
  daily: "2027-04-30",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3rkbQ1/8/8/3Np2p/4P1p1/5rP1/1P1p1qBK/3R4 w - - 0 1",
} satisfies ContentFile;
