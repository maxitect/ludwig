import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-efbi2",
  title: "Daily 2027-03-28",
  difficulty: 1,
  sourceNote: "Lichess puzzle eFbi2",
  daily: "2027-03-28",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "4R3/3r2kp/5r1R/p7/1p2Bp2/1P2nK2/P1p4P/8 w - - 0 1",
} satisfies ContentFile;
