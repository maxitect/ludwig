import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-dxubi",
  title: "Daily 2027-04-28",
  difficulty: 2,
  sourceNote: "Lichess puzzle dxUBi",
  daily: "2027-04-28",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r4b1r/ppBk2p1/7p/2pN4/2B3q1/3P4/P1PK1P2/4R3 w - - 0 1",
} satisfies ContentFile;
