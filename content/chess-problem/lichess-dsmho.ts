import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-dsmho",
  title: "Daily 2027-09-20",
  difficulty: 2,
  sourceNote: "Lichess puzzle dSmhO",
  daily: "2027-09-20",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "8/5p2/3q2pk/2b4p/8/5N1P/5PP1/Q5K1 w - - 0 1",
} satisfies ContentFile;
