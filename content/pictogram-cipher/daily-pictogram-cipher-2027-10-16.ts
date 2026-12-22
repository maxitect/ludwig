import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-10-16",
  title: "Daily cipher, 16 October",
  difficulty: 4,
  daily: "2027-10-16",
} satisfies ContentMeta;

export const content = {
  plaintext: "the second letter was posted before the first one had arrived",
  given: ["a", "e", "f", "i", "r", "t", "w"],
} satisfies Content;
