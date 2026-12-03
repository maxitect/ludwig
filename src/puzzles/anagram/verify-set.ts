import { addDays } from "@/utils/london-time";
import { sharesRoot } from "../crossword/standards";
import { lettersOf } from "./derive";
import type { Content } from "./schema";

export type AnagramEntry = {
  slug: string;
  daily?: string;
  content: Pick<Content, "answer" | "definitionHint">;
};

export type DatedCrosswordWords = { daily: string; words: string[] };

export type SecondSolution = {
  slug: string;
  answer: string;
  others: string[];
  hint: string;
  excused: boolean;
};

const CROSSWORD_GAP_DAYS = 7;
const MIN_ROOT_LENGTH = 4;

const sortedLetters = (text: string) => [...lettersOf(text)].sort().join("");
const wordsOf = (text: string) => text.toLowerCase().match(/[a-z]+/g) ?? [];

function leakedWord({ answer, definitionHint }: AnagramEntry["content"]) {
  const answerWords = wordsOf(answer).filter(
    (word) => word.length >= MIN_ROOT_LENGTH,
  );
  return wordsOf(definitionHint ?? "").find((word) =>
    answerWords.some(
      (answerWord) =>
        sharesRoot(word, answerWord) ||
        (word.length >= MIN_ROOT_LENGTH && answerWord.includes(word)),
    ),
  );
}

/**
 * Rules over the whole set of anagrams: no answer twice, no hint that gives its answer away, and
 * no answer whose letters spell another word unless the hint says "not <that word>". A dated
 * anagram also keeps its answer out of any crossword dated within a week of it.
 */
export function verifyAnagramSet(
  entries: AnagramEntry[],
  options: { dictionary: Iterable<string>; crosswords: DatedCrosswordWords[] },
) {
  const failures = new Map<string, string>();
  const fail = (slug: string, error: string) =>
    failures.set(
      slug,
      [failures.get(slug), error].filter(Boolean).join("; "),
    );

  const firstWith = new Map<string, string>();
  for (const { slug, content } of entries) {
    const letters = lettersOf(content.answer);
    const first = firstWith.get(letters);
    if (first) {
      fail(slug, `answer "${content.answer}" is already the answer of ${first}`);
    } else {
      firstWith.set(letters, slug);
    }
  }

  for (const { slug, content } of entries) {
    const leaked = leakedWord(content);
    if (leaked) {
      fail(slug, `hint contains "${leaked}", which gives away the answer`);
    }
  }

  const spellings = new Map<string, Set<string>>();
  for (const word of [
    ...options.dictionary,
    ...entries.map(({ content }) => lettersOf(content.answer)),
  ]) {
    const key = sortedLetters(word);
    spellings.set(key, (spellings.get(key) ?? new Set()).add(word));
  }
  const secondSolutions: SecondSolution[] = [];
  for (const { slug, content } of entries) {
    const own = lettersOf(content.answer);
    const others = [...(spellings.get(sortedLetters(own)) ?? [])].filter(
      (word) => word !== own,
    );
    if (!others.length) continue;
    const hint = content.definitionHint ?? "";
    const excused = others.every((other) =>
      hint.toLowerCase().includes(`not ${other}`),
    );
    secondSolutions.push({ slug, answer: content.answer, others, hint, excused });
    if (!excused) {
      fail(
        slug,
        `the letters of "${content.answer}" also spell ${others.join(", ")}; the hint must say "not <word>" for each`,
      );
    }
  }

  for (const { slug, daily, content } of entries) {
    if (!daily) continue;
    const answer = lettersOf(content.answer);
    const near = options.crosswords.find(
      ({ daily: crosswordDate, words }) =>
        words.some((word) => lettersOf(word) === answer) &&
        crosswordDate >= addDays(daily, -CROSSWORD_GAP_DAYS) &&
        crosswordDate <= addDays(daily, CROSSWORD_GAP_DAYS),
    );
    if (near) {
      fail(
        slug,
        `answer "${content.answer}" is also in the crossword of ${near.daily}, within ${CROSSWORD_GAP_DAYS} days`,
      );
    }
  }

  return { failures, secondSolutions };
}
