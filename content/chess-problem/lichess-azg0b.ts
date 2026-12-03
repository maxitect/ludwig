import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-azg0b",
  title: "Daily 2027-09-16",
  difficulty: 3,
  sourceNote: "Lichess puzzle AZG0B",
  daily: "2027-09-16",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2R5/8/8/8/3n4/8/1p1K4/1k1N3r w - - 0 1",
} satisfies ContentFile;
