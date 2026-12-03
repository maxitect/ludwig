import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-fbmlb",
  title: "Daily 2027-10-28",
  difficulty: 5,
  sourceNote: "Lichess puzzle fBmLb",
  daily: "2027-10-28",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6r1/4kp2/1Q5p/3RPp2/1b3q2/8/P4PPP/2r2R1K w - - 0 1",
} satisfies ContentFile;
