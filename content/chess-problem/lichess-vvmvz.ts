import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-vvmvz",
  title: "Daily 2027-05-27",
  difficulty: 1,
  sourceNote: "Lichess puzzle Vvmvz",
  daily: "2027-05-27",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "4q2r/5pp1/k4n2/8/1R6/1P2Q2P/P4P2/1K5b w - - 0 1",
} satisfies ContentFile;
