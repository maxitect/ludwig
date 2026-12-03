import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-0ksax",
  title: "Daily 2027-04-06",
  difficulty: 5,
  sourceNote: "Lichess puzzle 0ksAX",
  daily: "2027-04-06",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2r1kb1r/p4ppp/2q1bB2/4p3/Q1P5/2p3P1/PP2PP1P/3RK2R w Kk - 0 1",
} satisfies ContentFile;
