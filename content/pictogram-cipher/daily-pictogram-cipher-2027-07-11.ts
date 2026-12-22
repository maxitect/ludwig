import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-07-11",
  title: "Daily cipher, 11 July",
  difficulty: 5,
  daily: "2027-07-11",
} satisfies ContentMeta;

export const content = {
  plaintext: "she went out for bread and came back without so much as a crumb",
  given: ["a", "c", "d", "n", "w"],
} satisfies Content;
