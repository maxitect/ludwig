import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-10-26",
  title: "Daily cipher, 26 October",
  difficulty: 2,
  daily: "2027-10-26",
} satisfies ContentMeta;

export const content = {
  plaintext: "keep your voice low and your questions short on a doorstep.",
  shift: 11,
} satisfies Content;
