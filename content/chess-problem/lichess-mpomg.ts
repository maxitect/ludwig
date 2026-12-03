import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-mpomg",
  title: "Daily 2027-06-12",
  difficulty: 2,
  sourceNote: "Lichess puzzle MPOMG",
  daily: "2027-06-12",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "6rk/1p4p1/4R2p/4QP2/p7/7P/5qPK/8 w - - 0 1",
} satisfies ContentFile;
