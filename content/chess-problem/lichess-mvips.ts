import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-mvips",
  title: "Daily 2027-01-06",
  difficulty: 5,
  sourceNote: "Lichess puzzle MvIpS",
  daily: "2027-01-06",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/ppp5/8/4R3/2k4b/3N4/PPPK4/7r w - - 0 1",
} satisfies ContentFile;
