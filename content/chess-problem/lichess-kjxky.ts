import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-kjxky",
  title: "Daily 2026-12-25",
  difficulty: 3,
  sourceNote: "Lichess puzzle KjXKy",
  daily: "2026-12-25",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "q2k3r/5Qp1/5b1p/1pB1pP2/3pP3/8/1PP3PP/6K1 w - - 0 1",
} satisfies ContentFile;
