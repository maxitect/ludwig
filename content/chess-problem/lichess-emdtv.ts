import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-emdtv",
  title: "Daily 2027-06-19",
  difficulty: 4,
  sourceNote: "Lichess puzzle eMDtv",
  daily: "2027-06-19",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "rn4nr/ppp2R2/6kp/3B4/4P1bq/3P1Qb1/PPP3P1/RN4K1 w - - 0 1",
} satisfies ContentFile;
