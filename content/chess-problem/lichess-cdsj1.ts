import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-cdsj1",
  title: "Daily 2027-11-24",
  difficulty: 2,
  sourceNote: "Lichess puzzle Cdsj1",
  daily: "2027-11-24",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6kr/q4rp1/4Q2p/1p2p1pP/2p5/P3nPK1/1P6/3R3R w - - 0 1",
} satisfies ContentFile;
