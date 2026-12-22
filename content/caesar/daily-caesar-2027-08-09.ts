import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-08-09",
  title: "Daily cipher, 9 August",
  difficulty: 1,
  daily: "2027-08-09",
} satisfies ContentMeta;

export const content = {
  plaintext: "you cannot arrest a man for having an unusually good memory.",
  shift: 5,
} satisfies Content;
