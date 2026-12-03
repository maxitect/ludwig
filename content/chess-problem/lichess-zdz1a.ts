import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-zdz1a",
  title: "Daily 2027-03-06",
  difficulty: 4,
  sourceNote: "Lichess puzzle ZdZ1A",
  daily: "2027-03-06",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4r2k/ppp3p1/3b3p/8/8/2BP1n1Q/PP3qPP/2R4K w - - 0 1",
} satisfies ContentFile;
