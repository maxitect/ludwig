import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-j7stm",
  title: "Daily 2027-11-03",
  difficulty: 1,
  sourceNote: "Lichess puzzle J7STm",
  daily: "2027-11-03",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "1rbqk1nr/pp3p2/3p2p1/2p1b3/4P3/2PP1Qp1/PP4BP/RNB2RK1 w k - 0 1",
} satisfies ContentFile;
