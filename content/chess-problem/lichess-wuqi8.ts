import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-wuqi8",
  title: "Daily 2027-07-20",
  difficulty: 5,
  sourceNote: "Lichess puzzle Wuqi8",
  daily: "2027-07-20",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2qk2r/ppp1n2p/2npb1p1/1B1NN1pQ/4P3/3P4/PPP2KPP/R6R w kq - 0 1",
} satisfies ContentFile;
