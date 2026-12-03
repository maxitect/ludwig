import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-oagtv",
  title: "Daily 2027-08-03",
  difficulty: 4,
  sourceNote: "Lichess puzzle oAgTv",
  daily: "2027-08-03",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4r1k1/pp1Q1ppp/1q6/4rp2/8/1PP5/P3RnPP/RN4K1 w - - 0 1",
} satisfies ContentFile;
