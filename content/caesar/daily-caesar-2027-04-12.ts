import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-04-12",
  title: "Daily cipher, 12 April",
  difficulty: 1,
  daily: "2027-04-12",
} satisfies ContentMeta;

export const content = {
  plaintext: "three people heard the clock strike, and each of them counted wrong.",
  shift: 1,
} satisfies Content;
