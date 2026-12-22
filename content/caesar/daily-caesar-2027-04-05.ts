import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-04-05",
  title: "Daily cipher, 5 April",
  difficulty: 1,
  daily: "2027-04-05",
} satisfies ContentMeta;

export const content = {
  plaintext: "the gardener noticed, because gardeners notice where people stand.",
  shift: 23,
} satisfies Content;
