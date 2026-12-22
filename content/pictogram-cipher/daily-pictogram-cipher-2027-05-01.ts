import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-05-01",
  title: "Daily cipher, 1 May",
  difficulty: 4,
  daily: "2027-05-01",
} satisfies ContentMeta;

export const content = {
  plaintext: "the grass under the window had been pressed flat by something heavy",
  given: ["e", "h", "i", "o", "s", "u", "w"],
} satisfies Content;
