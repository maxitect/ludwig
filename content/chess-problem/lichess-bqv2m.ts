import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-bqv2m",
  title: "Daily 2027-07-04",
  difficulty: 4,
  sourceNote: "Lichess puzzle BQv2m",
  daily: "2027-07-04",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1b2k2/5p2/p3p1p1/1pb2n2/4q3/7Q/PP3PPP/3R1RK1 w - - 0 1",
} satisfies ContentFile;
