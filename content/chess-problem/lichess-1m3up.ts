import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-1m3up",
  title: "Daily 2027-01-11",
  difficulty: 5,
  sourceNote: "Lichess puzzle 1m3UP",
  daily: "2027-01-11",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r3r1k1/pb1p4/npp1q1pQ/8/2PP4/N5P1/PP3PP1/2K4R w - - 0 1",
} satisfies ContentFile;
