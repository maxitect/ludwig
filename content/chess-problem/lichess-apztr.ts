import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-apztr",
  title: "Daily 2027-08-11",
  difficulty: 2,
  sourceNote: "Lichess puzzle APztr",
  daily: "2027-08-11",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "5k2/4R1p1/2r1p1B1/6p1/5bP1/7P/4K3/8 w - - 0 1",
} satisfies ContentFile;
