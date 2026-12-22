import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-12-12",
  title: "Daily cipher, 12 December",
  difficulty: 5,
  daily: "2027-12-12",
} satisfies ContentMeta;

export const content = {
  plaintext: "she hid the bill beneath the clock where he would never dust",
  given: ["e", "k", "s", "u", "w"],
} satisfies Content;
