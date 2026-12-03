import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/napkin-maths/schema";

export const meta = {
  slug: "the-pawn-tickets",
  title: "The Pawn Tickets",
  difficulty: 2,
  publishedAt: new Date("2026-12-01T00:00:00Z"),
  hidden: { caseSlug: "the-pawnbrokers-window", casePosition: 3 },
  workings:
    "3w + 2r = 330 and w + 2r = 170. Subtract the second from the first: 2w = 160, so w = 80 and r = 45. Check: 3 x 80 + 2 x 45 = 330 and 80 + 2 x 45 = 170. The equations are independent (determinant 3 x 2 - 2 x 1 = 4), so the answer is unique.",
} satisfies ContentMeta;

export const content = {
  questionText:
    "The back of the pawn book, in Mr Hart's hand. How much, in pounds, did he lend on one watch?",
  answer: "80",
  lines: [
    "Lent this week",
    "3 watches + 2 rings = 330",
    "1 watch + 2 rings = 170",
    "same loan on every watch, and on every ring",
  ],
} satisfies Content;
