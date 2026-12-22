import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-03-02",
  title: "Daily cipher, 2 March",
  difficulty: 2,
  daily: "2027-03-02",
} satisfies ContentMeta;

export const content = {
  plaintext: "tell me what was for dinner and i will tell you who stayed late.",
  shift: 8,
} satisfies Content;
