import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-x540w",
  title: "Daily 2027-10-20",
  difficulty: 2,
  sourceNote: "Lichess puzzle X540w",
  daily: "2027-10-20",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "2r3k1/5ppp/2p5/3p1QN1/8/2q1P3/5PPP/r2R2K1 w - - 0 1",
} satisfies ContentFile;
