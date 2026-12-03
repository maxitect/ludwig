import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-09-01",
  title: "Spotted Sprinter",
  difficulty: 3,
  daily: "2027-09-01",
} satisfies ContentMeta;

export const content = {
  answer: "cheetah",
  definitionHint: "The fastest runner on four legs.",
  scrambleSeed: 2371,
} satisfies Content;
