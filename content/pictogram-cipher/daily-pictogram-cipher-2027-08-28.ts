import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-08-28",
  title: "Daily cipher, 28 August",
  difficulty: 4,
  daily: "2027-08-28",
} satisfies ContentMeta;

export const content = {
  plaintext: "the bed was made with hospital corners and he has never been a nurse",
  given: ["a", "e", "h", "i", "m", "n", "w"],
} satisfies Content;
