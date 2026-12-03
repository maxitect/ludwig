import { deriveAnswer, deriveRuns } from "./derive";
import type { Content } from "./schema";
import { sharesRoot } from "./standards";

export type CrosswordEntry = {
  slug: string;
  title: string;
  daily?: string;
  content: Pick<Content, "style" | "cells" | "clues">;
};

const MIN_PART_LENGTH = 4;
const FUNCTION_WORDS = new Set(["THE", "AND", "FOR"]);

const wordsOf = (text: string) => text.toUpperCase().match(/[A-Z]+/g) ?? [];

/** The clue text with case, punctuation and spacing ignored, so two clues that differ only in those count as one. */
export const clueKey = (text: string) => wordsOf(text).join(" ");

/**
 * The word of `text` that is, or shares a root with, one of the `answers`. With `containment`, also a word
 * that contains or sits inside an answer, which a title must avoid but a clue may do by chance (URGE in SURGEON).
 */
export function leakedWord(answers: string[], text: string, containment = false) {
  return wordsOf(text).find(
    (word) =>
      !FUNCTION_WORDS.has(word) &&
      answers.some(
        (answer) =>
          word === answer ||
          sharesRoot(word, answer) ||
          (containment &&
            ((word.length >= MIN_PART_LENGTH && answer.includes(word)) ||
              (answer.length >= MIN_PART_LENGTH && word.includes(answer)))),
      ),
  );
}

/**
 * Rules over the whole set of crosswords: no clue text or title twice, a daily's title gives away none
 * of its entries, and a daily Mini answers only with words of the allow-list.
 */
export function verifyCrosswordSet(
  entries: CrosswordEntry[],
  options: { allowList: Iterable<string> },
) {
  const allowed = new Set(options.allowList);
  const failures = new Map<string, string[]>();
  const fail = (slug: string, error: string) =>
    failures.set(slug, [...(failures.get(slug) ?? []), error]);

  const firstClue = new Map<string, string>();
  const firstTitle = new Map<string, string>();
  for (const { slug, title, daily, content } of entries) {
    const key = title.toLowerCase();
    const titled = firstTitle.get(key);
    if (titled) fail(slug, `title "${title}" is already the title of ${titled}`);
    else firstTitle.set(key, slug);

    for (const { clueText } of content.clues) {
      const keyed = clueKey(clueText);
      const first = firstClue.get(keyed);
      if (first) fail(slug, `clue "${clueText}" is also a clue of ${first}`);
      else firstClue.set(keyed, slug);
    }

    if (!daily) continue;
    const answers = deriveRuns(content.cells).map((run) =>
      deriveAnswer(content.cells, run),
    );
    const leaked = leakedWord(answers, title, true);
    if (leaked) fail(slug, `title contains "${leaked}", which gives away an entry`);
    if (content.style === "mini") {
      for (const answer of new Set(answers)) {
        if (!allowed.has(answer)) {
          fail(slug, `${answer} is not in the daily Mini word list`);
        }
      }
    }
  }
  return failures;
}
