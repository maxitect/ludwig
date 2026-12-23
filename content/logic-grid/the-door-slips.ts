import type { ContentMeta } from "../../scripts/content-files";
import { secondCasePublishedAt } from "../../src/config/second-case";
import type { Content } from "../../src/puzzles/logic-grid/schema";

export const meta = {
  slug: "the-door-slips",
  title: "The Door Slips",
  difficulty: 2,
  publishedAt: secondCasePublishedAt(),
  hidden: { caseSlug: "the-missing-moon", casePosition: 2 },
} satisfies ContentMeta;

export const content = {
  brief:
    "Monday's last four slips from the door. Each had a name, a time and the one thing carried out. They have come back in pieces. Put them together.",
  categories: [
    { name: "Name", items: ["Dr Sethi", "Mrs Dunn", "Mr Okoye", "Miss Hale"] },
    { name: "Left at", items: ["Quarter past eight", "Half past eight", "Quarter to nine", "Nine o'clock"] },
    { name: "Carrying", items: ["Umbrella", "Cake tin", "Music case", "Hat box"] },
  ],
  solution: [
    ["Dr Sethi", "Half past eight", "Umbrella"],
    ["Mrs Dunn", "Quarter past eight", "Cake tin"],
    ["Mr Okoye", "Quarter to nine", "Music case"],
    ["Miss Hale", "Nine o'clock", "Hat box"],
  ],
  clues: [
    {
      content: "The slip timed quarter past eight has a cake tin written on it.",
      rule: { kind: "is", a: "Quarter past eight", b: "Cake tin" },
    },
    {
      content: "I signed out at half past eight or at nine o'clock. Which, I forget.",
      speaker: "Miss Hale",
      rule: { kind: "either", a: "Miss Hale", b: "Half past eight", c: "Nine o'clock" },
    },
    {
      content: "The music case went out with Mr Okoye or with Miss Hale.",
      rule: { kind: "either", a: "Music case", b: "Mr Okoye", c: "Miss Hale" },
    },
    {
      content: "The nine o'clock slip does not mention an umbrella.",
      rule: { kind: "isNot", a: "Nine o'clock", b: "Umbrella" },
    },
    {
      content: "Whatever left at nine o'clock, it was not the music case.",
      rule: { kind: "isNot", a: "Music case", b: "Nine o'clock" },
    },
    {
      content: "The umbrella went home with Dr Sethi or with Mr Okoye.",
      rule: { kind: "either", a: "Umbrella", b: "Dr Sethi", c: "Mr Okoye" },
    },
    {
      content: "The music case was not signed out at half past eight.",
      rule: { kind: "isNot", a: "Half past eight", b: "Music case" },
    },
  ],
} satisfies Content;
