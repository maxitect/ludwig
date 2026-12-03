import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-xrzg2",
  title: "Daily 2027-04-08",
  difficulty: 2,
  sourceNote: "Lichess puzzle xRzg2",
  daily: "2027-04-08",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6k1/5p1p/5np1/r1N1pN2/1rp5/4P2P/5PP1/3R2K1 w - - 0 1",
} satisfies ContentFile;
