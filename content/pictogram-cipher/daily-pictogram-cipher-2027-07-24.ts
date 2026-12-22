import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-07-24",
  title: "Daily cipher, 24 July",
  difficulty: 4,
  daily: "2027-07-24",
} satisfies ContentMeta;

export const content = {
  plaintext: "the shop was shut that day so where did he find fresh flowers",
  given: ["e", "h", "i", "n", "p", "w", "y"],
} satisfies Content;
