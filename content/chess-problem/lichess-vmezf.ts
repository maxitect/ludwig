import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-vmezf",
  title: "Daily 2027-08-25",
  difficulty: 1,
  sourceNote: "Lichess puzzle vMeZf",
  daily: "2027-08-25",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "4nkr1/pp5Q/2p2pBp/3p4/5q2/2P4P/PP3PP1/6K1 w - - 0 1",
} satisfies ContentFile;
