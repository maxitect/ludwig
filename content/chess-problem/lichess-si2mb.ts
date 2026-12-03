import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-si2mb",
  title: "Daily 2027-11-20",
  difficulty: 3,
  sourceNote: "Lichess puzzle SI2MB",
  daily: "2027-11-20",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5rk1/p4Npp/1q6/3nn3/8/1B2r3/PP3QPP/5RK1 w - - 0 1",
} satisfies ContentFile;
