import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-02-02",
  title: "Daily cipher, 2 February",
  difficulty: 2,
  daily: "2027-02-02",
} satisfies ContentMeta;

export const content = {
  plaintext: "the obvious answer has been left there for you to find.",
  shift: 19,
} satisfies Content;
