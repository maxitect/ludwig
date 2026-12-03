import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-pgguz",
  title: "Daily 2027-06-23",
  difficulty: 3,
  sourceNote: "Lichess puzzle PGGUZ",
  daily: "2027-06-23",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2qr3/pp3p1b/4kb2/3p2pP/1BpPP3/8/PP3PP1/R2BK2R w KQ - 0 1",
} satisfies ContentFile;
