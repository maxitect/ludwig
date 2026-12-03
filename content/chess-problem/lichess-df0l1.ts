import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-df0l1",
  title: "Daily 2027-06-21",
  difficulty: 1,
  sourceNote: "Lichess puzzle dF0L1",
  daily: "2027-06-21",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r2qkb1r/ppp1pppp/3p1n2/4N3/2B1P3/2PP3P/PP3PP1/RNBbK2R w KQkq - 0 1",
} satisfies ContentFile;
