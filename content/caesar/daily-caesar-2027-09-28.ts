import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-09-28",
  title: "Daily cipher, 28 September",
  difficulty: 2,
  daily: "2027-09-28",
} satisfies ContentMeta;

export const content = {
  plaintext: "good detectives walk home the long way to see who is still awake.",
  shift: 6,
} satisfies Content;
