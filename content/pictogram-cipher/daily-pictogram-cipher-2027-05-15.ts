import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-05-15",
  title: "Daily cipher, 15 May",
  difficulty: 4,
  daily: "2027-05-15",
} satisfies ContentMeta;

export const content = {
  plaintext: "the dentist saw him at noon so he could not have been at the river",
  given: ["b", "e", "l", "m", "r", "t", "v", "w"],
} satisfies Content;
