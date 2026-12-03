import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-dueby",
  title: "Daily 2027-11-02",
  difficulty: 5,
  sourceNote: "Lichess puzzle duebY",
  daily: "2027-11-02",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/8/R5pp/5k2/5PpK/2r4P/2P1R3/2r5 w - - 0 1",
} satisfies ContentFile;
