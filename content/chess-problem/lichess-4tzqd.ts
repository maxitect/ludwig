import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-4tzqd",
  title: "Daily 2027-11-06",
  difficulty: 4,
  sourceNote: "Lichess puzzle 4tzqd",
  daily: "2027-11-06",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6k1/2rr2pp/p4p2/Pp1b1P2/1B6/7P/2P2KP1/3BR3 w - - 0 1",
} satisfies ContentFile;
