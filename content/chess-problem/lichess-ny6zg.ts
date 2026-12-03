import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ny6zg",
  title: "Daily 2027-03-05",
  difficulty: 3,
  sourceNote: "Lichess puzzle Ny6zg",
  daily: "2027-03-05",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6k1/5pbp/3p2p1/2n1q2n/1rB5/2N2Q1P/6P1/1R4K1 w - - 0 1",
} satisfies ContentFile;
