import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-xcgd5",
  title: "Daily 2027-08-01",
  difficulty: 2,
  sourceNote: "Lichess puzzle XCgD5",
  daily: "2027-08-01",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r3bkn1/2q2r2/p4B2/1p1pP1Q1/2pP4/2P5/2P3PP/5RK1 w - - 0 1",
} satisfies ContentFile;
