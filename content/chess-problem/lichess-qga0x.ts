import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-qga0x",
  title: "Daily 2027-02-15",
  difficulty: 5,
  sourceNote: "Lichess puzzle QGa0X",
  daily: "2027-02-15",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1q1kb1r/pp3ppp/n2Pp3/1N2nb2/Q7/8/PP1P1PPP/R1B1KB1R w KQkq - 0 1",
} satisfies ContentFile;
