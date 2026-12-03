import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-jusi2",
  title: "Daily 2027-04-14",
  difficulty: 3,
  sourceNote: "Lichess puzzle jUSi2",
  daily: "2027-04-14",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2kr3r/p1pq4/1n2b3/1P2pp1p/Q6b/P2P2P1/4PPBK/RN3R2 w - - 0 1",
} satisfies ContentFile;
