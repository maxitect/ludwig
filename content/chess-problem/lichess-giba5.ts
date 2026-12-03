import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-giba5",
  title: "Daily 2027-01-31",
  difficulty: 5,
  sourceNote: "Lichess puzzle gIba5",
  daily: "2027-01-31",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r3kbnr/pp3pp1/2P1p3/q3n1Bp/7P/3Q4/PP3PP1/3R1KNR w kq - 0 1",
} satisfies ContentFile;
