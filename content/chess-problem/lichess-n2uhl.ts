import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-n2uhl",
  title: "Daily 2027-05-17",
  difficulty: 1,
  sourceNote: "Lichess puzzle N2uhL",
  daily: "2027-05-17",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r1bk1b1r/5Qpp/8/p1P1N3/4n3/2P1P3/PP4qP/RN1K3R w - - 0 1",
} satisfies ContentFile;
