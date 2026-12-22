import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-05-09",
  title: "Daily cipher, 9 May",
  difficulty: 5,
  daily: "2027-05-09",
} satisfies ContentMeta;

export const content = {
  plaintext: "we asked for the time and he gave us the date of his last holiday",
  given: ["g", "r", "u", "v", "w"],
} satisfies Content;
