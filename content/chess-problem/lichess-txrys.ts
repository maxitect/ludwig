import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-txrys",
  title: "Daily 2027-02-07",
  difficulty: 2,
  sourceNote: "Lichess puzzle tXryS",
  daily: "2027-02-07",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2q1Nk1/ppp2ppp/2np4/2b1p3/2B5/2PP1QnP/PP4P1/R1B1K3 w Q - 0 1",
} satisfies ContentFile;
