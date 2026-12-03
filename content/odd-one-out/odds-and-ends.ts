import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/odd-one-out/schema";

export const meta = {
  slug: "odds-and-ends",
  title: "Odds and Ends",
  difficulty: 2,
  publishedAt: new Date("2026-12-01T00:00:00Z"),
  hidden: { place: "left-middle" },
  reviewNote:
    "Kingdom, pawnshop, rookery and bishopric each begin with a chess piece (king, pawn, rook, bishop); lighthouse does not. No other property splits a different item from the other four: none is a living thing, kingdom and bishopric are realms, pawnshop and lighthouse are buildings, a rookery is a place, and the only unique length (lighthouse, 10) picks the same answer.",
} satisfies ContentMeta;

export const content = {
  promptText:
    "Found loose at the back of a drawer. Four of these share something. Which is the odd one out?",
  items: ["Kingdom", "Pawnshop", "Rookery", "Bishopric", "Lighthouse"],
  solution: {
    itemPosition: 4,
    explanation:
      "Kingdom, pawnshop, rookery and bishopric each begin with a chess piece: king, pawn, rook and bishop. Lighthouse does not.",
  },
} satisfies Content;
