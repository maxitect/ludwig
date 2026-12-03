import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-5bxct",
  title: "Daily 2026-12-30",
  difficulty: 3,
  sourceNote: "Lichess puzzle 5bXct",
  daily: "2026-12-30",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4r1k1/pp2rppp/5q2/1Q6/3p4/5n2/PPP2PPP/R3RK2 w - - 0 1",
} satisfies ContentFile;
