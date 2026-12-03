import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-jnjbc",
  title: "Daily 2027-08-06",
  difficulty: 2,
  sourceNote: "Lichess puzzle jNJbc",
  daily: "2027-08-06",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1b4k/pp3RbB/6Qp/4q3/3r4/2P5/P6P/R5K1 w - - 0 1",
} satisfies ContentFile;
