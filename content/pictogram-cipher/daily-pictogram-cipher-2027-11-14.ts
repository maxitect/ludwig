import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-11-14",
  title: "Daily cipher, 14 November",
  difficulty: 5,
  daily: "2027-11-14",
} satisfies ContentMeta;

export const content = {
  plaintext: "do not be hasty when an answer arrives all wrapped up with a bow",
  given: ["a", "i", "l", "t", "u"],
} satisfies Content;
