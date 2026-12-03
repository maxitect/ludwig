import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-zrlv7",
  title: "Daily 2027-09-15",
  difficulty: 2,
  sourceNote: "Lichess puzzle zRlV7",
  daily: "2027-09-15",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3r4/p2r2R1/5k2/5P2/1n2P3/4K3/6RP/8 w - - 0 1",
} satisfies ContentFile;
