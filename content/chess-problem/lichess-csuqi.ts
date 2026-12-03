import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-csuqi",
  title: "Daily 2027-11-18",
  difficulty: 1,
  sourceNote: "Lichess puzzle CsuQI",
  daily: "2027-11-18",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "2r1r3/3k4/1Q6/2p1P3/1pP5/8/6K1/8 w - - 0 1",
} satisfies ContentFile;
