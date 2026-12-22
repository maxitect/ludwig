import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-10-30",
  title: "Daily cipher, 30 October",
  difficulty: 4,
  daily: "2027-10-30",
} satisfies ContentMeta;

export const content = {
  plaintext: "a dripping tap is company enough for someone listening in the dark",
  given: ["c", "d", "f", "i", "k", "m", "n", "t"],
} satisfies Content;
