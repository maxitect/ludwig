import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-04-30",
  title: "Days on the Wall",
  difficulty: 4,
  daily: "2027-04-30",
} satisfies ContentMeta;

export const content = {
  answer: "calendar",
  definitionHint: "It shows the days, weeks and months of the year.",
  scrambleSeed: 2247,
} satisfies Content;
