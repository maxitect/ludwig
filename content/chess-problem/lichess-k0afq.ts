import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-k0afq",
  title: "Daily 2027-07-08",
  difficulty: 3,
  sourceNote: "Lichess puzzle k0AFq",
  daily: "2027-07-08",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2R5/3rq1pk/p4r1p/1p3P2/2p5/P2p1P2/1P3PQP/2K3R1 w - - 0 1",
} satisfies ContentFile;
