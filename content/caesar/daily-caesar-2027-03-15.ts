import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-03-15",
  title: "Daily cipher, 15 March",
  difficulty: 1,
  daily: "2027-03-15",
} satisfies ContentMeta;

export const content = {
  plaintext: "never argue with a witness who is still making up their mind.",
  shift: 5,
} satisfies Content;
