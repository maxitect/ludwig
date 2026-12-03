import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-qu2rz",
  title: "Daily 2026-12-26",
  difficulty: 4,
  sourceNote: "Lichess puzzle qu2rZ",
  daily: "2026-12-26",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r3kbnr/pbp2ppp/1p6/8/3q4/2N5/PPP1BPPP/R1B1R1K1 w kq - 0 1",
} satisfies ContentFile;
