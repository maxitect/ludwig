import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-3gtja",
  title: "Daily 2027-11-10",
  difficulty: 3,
  sourceNote: "Lichess puzzle 3gTJA",
  daily: "2027-11-10",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3k4/ppq4r/2p4p/6pB/4p3/BP2P2P/P5Pb/5R1K w - - 0 1",
} satisfies ContentFile;
