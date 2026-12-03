import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-dt3es",
  title: "Daily 2027-09-23",
  difficulty: 5,
  sourceNote: "Lichess puzzle dT3es",
  daily: "2027-09-23",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2kr1b1r/1pp1pppp/p4n2/4N3/5Bb1/P1N3P1/2q2PBP/1R2K2R w K - 0 1",
} satisfies ContentFile;
