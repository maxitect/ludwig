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
      content: "The hat box is on the nine o'clock slip.",
      rule: { kind: "is", a: "Nine o'clock", b: "Hat box" },
    },
    {
      content: "The quarter past eight slip is signed by Dr Sethi or by Mrs Dunn. Their hands are much alike.",
      rule: { kind: "either", a: "Quarter past eight", b: "Dr Sethi", c: "Mrs Dunn" },
    },
    {
      content: "The half past eight slip has the same trouble: it is Dr Sethi's or Mrs Dunn's.",
      rule: { kind: "either", a: "Half past eight", b: "Dr Sethi", c: "Mrs Dunn" },
    },
    {
      content: "The hat box went home with Mrs Dunn or with Miss Hale. Nobody else came in a hat.",
      rule: { kind: "either", a: "Hat box", b: "Mrs Dunn", c: "Miss Hale" },
    },
    {
      content: "I saw the umbrella go. It was Dr Sethi's or Miss Hale's.",
      speaker: "Mr Okoye",
      rule: { kind: "either", a: "Umbrella", b: "Dr Sethi", c: "Miss Hale" },
    },
    {
      content: "Whoever signed at quarter past eight was carrying a cake tin or a music case.",
      rule: { kind: "either", a: "Quarter past eight", b: "Cake tin", c: "Music case" },
    },
    {
      content: "The quarter to nine slip does not mention a cake tin.",
      rule: { kind: "isNot", a: "Quarter to nine", b: "Cake tin" },
    },
  ],
} satisfies Content;
