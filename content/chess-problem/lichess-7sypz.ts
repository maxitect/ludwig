import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-7sypz",
  title: "Daily 2027-10-21",
  difficulty: 3,
  sourceNote: "Lichess puzzle 7SyPz",
  daily: "2027-10-21",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "7k/2p3qp/3b4/pP6/P2B4/6Pb/7P/4R1K1 w - - 0 1",
} satisfies ContentFile;
