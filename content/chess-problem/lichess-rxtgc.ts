import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-rxtgc",
  title: "Daily 2027-01-18",
  difficulty: 2,
  sourceNote: "Lichess puzzle rXtgC",
  daily: "2027-01-18",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6r1/4p1k1/p2p2pp/2pPb1N1/3n4/2B5/1P4PP/5RK1 w - - 0 1",
} satisfies ContentFile;
