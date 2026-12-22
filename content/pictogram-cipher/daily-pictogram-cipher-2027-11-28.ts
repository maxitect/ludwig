import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-11-28",
  title: "Daily cipher, 28 November",
  difficulty: 5,
  daily: "2027-11-28",
} satisfies ContentMeta;

export const content = {
  plaintext: "the clock on the church was slow and he set his watch by it",
  given: ["b", "d", "k", "n", "w", "y"],
} satisfies Content;
