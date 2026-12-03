import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-khsik",
  title: "Daily 2026-12-08",
  difficulty: 1,
  sourceNote: "Lichess puzzle KhSIK",
  daily: "2026-12-08",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "2r2r2/pp5k/6pn/4Q2N/8/3q4/PPP3PP/2K2R2 w - - 0 1",
} satisfies ContentFile;
