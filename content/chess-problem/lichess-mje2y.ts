import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-mje2y",
  title: "Daily 2027-04-12",
  difficulty: 1,
  sourceNote: "Lichess puzzle MJe2y",
  daily: "2027-04-12",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r5k1/2p2ppp/pp1p3r/4p2q/1PP1Q3/P4PP1/5P1P/2R1R1K1 w - - 0 1",
} satisfies ContentFile;
