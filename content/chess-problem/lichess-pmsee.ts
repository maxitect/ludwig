import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-pmsee",
  title: "Daily 2027-06-03",
  difficulty: 3,
  sourceNote: "Lichess puzzle pmsEE",
  daily: "2027-06-03",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3N4/pp4pp/5pk1/3R4/P4PnP/8/2r3P1/6K1 w - - 0 1",
} satisfies ContentFile;
