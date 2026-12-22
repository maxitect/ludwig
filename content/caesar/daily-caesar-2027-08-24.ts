import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-08-24",
  title: "Daily cipher, 24 August",
  difficulty: 2,
  daily: "2027-08-24",
} satisfies ContentMeta;

export const content = {
  plaintext: "half the battle is finding a chair from which you can see the door.",
  shift: 6,
} satisfies Content;
