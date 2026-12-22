import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-06-28",
  title: "Daily cipher, 28 June",
  difficulty: 1,
  daily: "2027-06-28",
} satisfies ContentMeta;

export const content = {
  plaintext: "curiosity is not a crime, though it has certainly annoyed a few people.",
  shift: 24,
} satisfies Content;
