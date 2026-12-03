import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-plwtd",
  title: "Daily 2027-04-13",
  difficulty: 2,
  sourceNote: "Lichess puzzle pLwTd",
  daily: "2027-04-13",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r1b2k2/pp1n2p1/2p2p2/6N1/2B5/8/4R1PP/6K1 w - - 0 1",
} satisfies ContentFile;
