import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-dybqx",
  title: "Daily 2027-08-30",
  difficulty: 1,
  sourceNote: "Lichess puzzle dYBQX",
  daily: "2027-08-30",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "6rk/p1qn2pp/2p4N/1pP2P2/3P4/4P2P/PP4P1/R4RK1 w - - 0 1",
} satisfies ContentFile;
