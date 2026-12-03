import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-psgcz",
  title: "Daily 2027-08-31",
  difficulty: 2,
  sourceNote: "Lichess puzzle psGcz",
  daily: "2027-08-31",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "5rk1/1b2bp2/p3p1pQ/1p2qN2/8/P1r5/1PP3PP/5R1K w - - 0 1",
} satisfies ContentFile;
