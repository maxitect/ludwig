import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-08-15",
  title: "Daily cipher, 15 August",
  difficulty: 5,
  daily: "2027-08-15",
} satisfies ContentMeta;

export const content = {
  plaintext: "look under the lining of the drawer where the paper does not sit flat",
  given: ["e", "k", "l", "s", "w"],
} satisfies Content;
