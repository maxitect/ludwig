import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-yyzfm",
  title: "Daily 2027-01-15",
  difficulty: 4,
  sourceNote: "Lichess puzzle YYZfM",
  daily: "2027-01-15",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3r2k1/pp3p1p/1q3bp1/5N2/4Q3/1P6/P4PPP/4R1K1 w - - 0 1",
} satisfies ContentFile;
