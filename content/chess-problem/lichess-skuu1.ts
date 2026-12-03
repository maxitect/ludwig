import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-skuu1",
  title: "Daily 2027-07-15",
  difficulty: 5,
  sourceNote: "Lichess puzzle Skuu1",
  daily: "2027-07-15",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r3k1nr/ppp2ppp/2n5/7q/3PNP1b/2P2bP1/PP2Q2P/R1B1KB1R w KQkq - 0 1",
} satisfies ContentFile;
