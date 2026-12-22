import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-02-27",
  title: "Daily cipher, 27 February",
  difficulty: 4,
  daily: "2027-02-27",
} satisfies ContentMeta;

export const content = {
  plaintext: "if two clocks in one house disagree then ask who winds them",
  given: ["c", "d", "e", "f", "g", "k", "l", "m", "o", "r"],
} satisfies Content;
