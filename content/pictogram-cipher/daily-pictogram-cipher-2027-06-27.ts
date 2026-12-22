import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-06-27",
  title: "Daily cipher, 27 June",
  difficulty: 5,
  daily: "2027-06-27",
} satisfies ContentMeta;

export const content = {
  plaintext: "you can learn a great deal from what a person throws away",
  given: ["a", "c", "d", "l", "u"],
} satisfies Content;
