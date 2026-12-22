import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-02-23",
  title: "Daily cipher, 23 February",
  difficulty: 2,
  daily: "2027-02-23",
} satisfies ContentMeta;

export const content = {
  plaintext: "there is no such thing as a silly question before lunch.",
  shift: 13,
} satisfies Content;
