import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-12-19",
  title: "Daily cipher, 19 December",
  difficulty: 5,
  daily: "2027-12-19",
} satisfies ContentMeta;

export const content = {
  plaintext: "we asked where he had been and he began with what he had eaten",
  given: ["a", "e", "h", "i", "t"],
} satisfies Content;
