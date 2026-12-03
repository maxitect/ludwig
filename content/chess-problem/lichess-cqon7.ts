import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-cqon7",
  title: "Daily 2027-07-01",
  difficulty: 1,
  sourceNote: "Lichess puzzle Cqon7",
  daily: "2027-07-01",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r2qk1nr/1bpp1ppp/pbn5/1p1BN3/4P3/Q1P5/P2P1PPP/RNB1K2R w KQkq - 0 1",
} satisfies ContentFile;
