import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-tjscx",
  title: "Daily 2027-04-21",
  difficulty: 5,
  sourceNote: "Lichess puzzle tjsCX",
  daily: "2027-04-21",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r3kr2/pp2bpQp/8/qb1R4/8/8/PPP2PPP/3KR3 w q - 0 1",
} satisfies ContentFile;
