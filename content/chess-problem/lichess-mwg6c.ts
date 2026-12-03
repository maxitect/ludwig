import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-mwg6c",
  title: "Daily 2027-09-08",
  difficulty: 5,
  sourceNote: "Lichess puzzle mwG6C",
  daily: "2027-09-08",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3R4/p1p4k/4Rp2/8/2p2BP1/5q2/Pr5P/6K1 w - - 0 1",
} satisfies ContentFile;
