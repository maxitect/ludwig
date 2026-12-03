import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-mm3db",
  title: "Daily 2027-03-03",
  difficulty: 1,
  sourceNote: "Lichess puzzle Mm3dB",
  daily: "2027-03-03",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "8/8/8/7p/8/6K1/R7/6kq w - - 0 1",
} satisfies ContentFile;
