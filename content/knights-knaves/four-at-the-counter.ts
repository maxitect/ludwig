import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/knights-knaves/schema";

export const meta = {
  slug: "four-at-the-counter",
  title: "Four at the Counter",
  difficulty: 2,
  publishedAt: new Date("2026-12-01T00:00:00Z"),
  hidden: { caseSlug: "the-pawnbrokers-window", casePosition: 2 },
} satisfies ContentMeta;

export const content = {
  questionText:
    "Four people were in the shop when it closed. The sergeant's notebook says each of them either told the truth all evening or lied all evening. Decide who is which.",
  characters: [
    {
      name: "Edwin",
      role: "knave",
      statements: [
        { content: "Mabel is a liar.", claim: { kind: "is", who: "Mabel", role: "knave" } },
      ],
    },
    {
      name: "Mabel",
      role: "knight",
      statements: [
        { content: "Edwin and Mr Hart are not alike.", claim: { kind: "different", a: "Edwin", b: "Mr Hart" } },
      ],
    },
    {
      name: "Mr Hart",
      role: "knight",
      statements: [
        { content: "Exactly one of us four is lying.", claim: { kind: "exactly", role: "knave", n: 1 } },
      ],
    },
    {
      name: "Ruth",
      role: "knight",
      statements: [
        { content: "Edwin is lying.", claim: { kind: "is", who: "Edwin", role: "knave" } },
      ],
    },
  ],
} satisfies Content;
