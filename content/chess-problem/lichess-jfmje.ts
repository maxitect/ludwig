import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-jfmje",
  title: "Daily 2027-07-03",
  difficulty: 3,
  sourceNote: "Lichess puzzle JfmjE",
  daily: "2027-07-03",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r5kr/pp1Q2p1/2pb1p2/8/1P1qP3/P2P3R/6PP/2R4K w - - 0 1",
} satisfies ContentFile;
