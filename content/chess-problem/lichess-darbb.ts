import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-darbb",
  title: "Daily 2027-08-24",
  difficulty: 5,
  sourceNote: "Lichess puzzle dArBB",
  daily: "2027-08-24",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/1K3p2/p7/8/1Pkb4/5Q2/P7/6q1 w - - 0 1",
} satisfies ContentFile;
