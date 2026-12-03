import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-uzaqz",
  title: "Daily 2027-07-02",
  difficulty: 2,
  sourceNote: "Lichess puzzle UzAqZ",
  daily: "2027-07-02",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "1b6/k1r5/3p4/PQ1B4/3P2p1/6q1/4p3/1K1R4 w - - 0 1",
} satisfies ContentFile;
