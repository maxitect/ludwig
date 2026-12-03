import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-fmmia",
  title: "Daily 2027-06-29",
  difficulty: 4,
  sourceNote: "Lichess puzzle fmMiA",
  daily: "2027-06-29",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r7/4k2p/4pp2/1p1p1q1B/1Pp5/6QP/r5PK/8 w - - 0 1",
} satisfies ContentFile;
