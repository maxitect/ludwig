import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-wd6ve",
  title: "Daily 2027-10-12",
  difficulty: 4,
  sourceNote: "Lichess puzzle wd6VE",
  daily: "2027-10-12",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2r1r2k/p2n2p1/1pq3p1/2P5/1P3Q2/8/P4R2/5RK1 w - - 0 1",
} satisfies ContentFile;
