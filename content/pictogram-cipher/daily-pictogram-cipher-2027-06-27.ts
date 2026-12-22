import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-06-27",
  title: "Daily cipher, 27 June",
  difficulty: 5,
  daily: "2027-06-27",
} satisfies ContentMeta;

export const content = {
  plaintext: "the bread knife is in the wrong drawer and the cook is furious",
  given: ["c", "f", "k", "s", "t", "u"],
} satisfies Content;
