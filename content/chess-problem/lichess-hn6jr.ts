import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-hn6jr",
  title: "Daily 2027-10-10",
  difficulty: 2,
  sourceNote: "Lichess puzzle hn6jr",
  daily: "2027-10-10",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "4k3/3n3R/p2qN3/3P4/4B3/2P1P3/2K4p/8 w - - 0 1",
} satisfies ContentFile;
