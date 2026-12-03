import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-xjcyd",
  title: "Daily 2027-09-19",
  difficulty: 1,
  sourceNote: "Lichess puzzle XJCyD",
  daily: "2027-09-19",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "5rk1/pp4pp/3Q4/3q3r/4p1b1/BP2P1P1/P4P1P/R5K1 w - - 0 1",
} satisfies ContentFile;
