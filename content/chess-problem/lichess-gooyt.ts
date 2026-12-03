import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-gooyt",
  title: "Daily 2027-02-28",
  difficulty: 3,
  sourceNote: "Lichess puzzle GooYT",
  daily: "2027-02-28",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3r2k1/5ppp/p5q1/Qppr4/2P2n2/1P5P/P2R1PP1/3R3K w - - 0 1",
} satisfies ContentFile;
