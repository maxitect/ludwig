import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-awuny",
  title: "Daily 2027-11-17",
  difficulty: 5,
  sourceNote: "Lichess puzzle aWUnY",
  daily: "2027-11-17",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "rnb2rk1/pp3ppp/2p5/4P2Q/4p3/1BP5/P1P2P1P/2KR2Nq w - - 0 1",
} satisfies ContentFile;
