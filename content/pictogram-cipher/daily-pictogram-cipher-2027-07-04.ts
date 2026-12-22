import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-07-04",
  title: "Daily cipher, 4 July",
  difficulty: 5,
  daily: "2027-07-04",
} satisfies ContentMeta;

export const content = {
  plaintext: "watch which of them glances at the clock when the phone rings",
  given: ["f", "i", "m", "r", "s", "w"],
} satisfies Content;
