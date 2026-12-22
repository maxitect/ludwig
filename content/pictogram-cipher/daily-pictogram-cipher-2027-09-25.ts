import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-09-25",
  title: "Daily cipher, 25 September",
  difficulty: 4,
  daily: "2027-09-25",
} satisfies ContentMeta;

export const content = {
  plaintext: "no one buys that much rope for the sake of a single parcel",
  given: ["b", "e", "g", "i", "k", "o", "y"],
} satisfies Content;
