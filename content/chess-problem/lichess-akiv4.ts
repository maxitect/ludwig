import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-akiv4",
  title: "Daily 2027-08-12",
  difficulty: 3,
  sourceNote: "Lichess puzzle AKIV4",
  daily: "2027-08-12",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2r5/p3Q3/1p4k1/6p1/3Pp3/P1q1P1b1/2P2rP1/2RK3R w - - 0 1",
} satisfies ContentFile;
