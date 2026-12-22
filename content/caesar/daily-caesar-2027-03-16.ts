import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-03-16",
  title: "Daily cipher, 16 March",
  difficulty: 2,
  daily: "2027-03-16",
} satisfies ContentMeta;

export const content = {
  plaintext: "if you hear yourself being clever, stop and check the dates.",
  shift: 10,
} satisfies Content;
