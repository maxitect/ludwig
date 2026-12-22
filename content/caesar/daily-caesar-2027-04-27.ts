import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-04-27",
  title: "Daily cipher, 27 April",
  difficulty: 2,
  daily: "2027-04-27",
} satisfies ContentMeta;

export const content = {
  plaintext: "he locked the gate behind him out of habit, and habit gave him away.",
  shift: 6,
} satisfies Content;
