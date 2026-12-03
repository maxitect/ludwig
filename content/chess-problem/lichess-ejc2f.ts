import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ejc2f",
  title: "Daily 2027-10-04",
  difficulty: 1,
  sourceNote: "Lichess puzzle eJc2F",
  daily: "2027-10-04",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r1b1kbnr/ppp2ppp/4q3/4n1B1/4P3/5N2/PPP3PP/RN1QKB1R w KQkq - 0 1",
} satisfies ContentFile;
