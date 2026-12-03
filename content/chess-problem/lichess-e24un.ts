import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-e24un",
  title: "Daily 2027-05-25",
  difficulty: 4,
  sourceNote: "Lichess puzzle E24UN",
  daily: "2027-05-25",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2qr1k1/5pb1/2p1n3/1pPpN1p1/pP1P4/P2B2B1/4b1PP/1Q3RK1 w - - 0 1",
} satisfies ContentFile;
