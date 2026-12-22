import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-05-30",
  title: "Daily cipher, 30 May",
  difficulty: 5,
  daily: "2027-05-30",
} satisfies ContentMeta;

export const content = {
  plaintext: "there are two cups on the draining board and he lives alone",
  given: ["c", "l", "p", "t", "v"],
} satisfies Content;
