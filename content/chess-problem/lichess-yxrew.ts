import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-yxrew",
  title: "Daily 2027-09-24",
  difficulty: 1,
  sourceNote: "Lichess puzzle YXREw",
  daily: "2027-09-24",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r1bq4/pp2n1pk/2n1Nr2/3pp3/2pP1PQ1/2P5/P1PB2PP/R4RK1 w - - 0 1",
} satisfies ContentFile;
