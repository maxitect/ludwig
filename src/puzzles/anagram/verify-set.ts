import { addDays } from "@/utils/london-time";
import { sharesRoot } from "../crossword/standards";
import { lettersOf } from "./derive";
import type { Content } from "./schema";

export type AnagramEntry = {
  slug: string;
  daily?: string;
  title: string;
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
const MIN_PART_LENGTH = 3;

const sortedLetters = (text: string) => [...lettersOf(text)].sort().join("");
const wordsOf = (text: string) => text.toLowerCase().match(/[a-z]+/g) ?? [];
const singular = (word: string) => word.replace(/s$/, "");

/** Each word of the answer, plus both halves of a word that is two dictionary words run together. */
function partsOf(answer: string, dictionary: Set<string>) {
  return wordsOf(answer).flatMap((word) => {
    const parts = [word];
    for (let cut = MIN_PART_LENGTH; cut <= word.length - MIN_PART_LENGTH; cut++) {
      const halves = [word.slice(0, cut), word.slice(cut)];
      if (halves.every((half) => dictionary.has(half))) parts.push(...halves);
    }
    return parts;
  });
}

function leakedWord(answer: string, text: string, dictionary: Set<string>) {
  const parts = partsOf(answer, dictionary);
  return wordsOf(text).find((word) =>
    parts.some(
      (part) =>
        singular(word) === singular(part) ||
        sharesRoot(word.toUpperCase(), part.toUpperCase()) ||
        (word.length >= MIN_ROOT_LENGTH && part.includes(word)) ||
        (part.length >= MIN_ROOT_LENGTH && word.includes(part)),
    ),
  );
}

/** The American spelling of a British -tre, -bre or -chre word, which uses the same letters. */
function americanSpelling(word: string) {
  return /(t|b|ch)re$/.test(word) ? `${word.slice(0, -2)}er` : undefined;
}

/**
 * Rules over the whole set of anagrams: no answer or title twice, no hint or title that gives its
 * answer away, and no answer whose letters spell another word unless the hint says "not <that word>".
 * A dated anagram also keeps its answer out of any crossword dated within a week of it. `unchecked`
 * lists the answers longer than every dictionary word, which the second-spelling rule cannot judge.
 */
export function verifyAnagramSet(
  entries: AnagramEntry[],
  options: { dictionary: Iterable<string>; crosswords: DatedCrosswordWords[] },
) {
  const dictionary = new Set(options.dictionary);
  const longest = [...dictionary].reduce((max, word) => Math.max(max, word.length), 0);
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

  const firstTitled = new Map<string, string>();
  for (const { slug, title } of entries) {
    const key = title.toLowerCase();
    const first = firstTitled.get(key);
    if (first) {
      fail(slug, `title "${title}" is already the title of ${first}`);
    } else {
      firstTitled.set(key, slug);
    }
  }

  for (const { slug, title, content } of entries) {
    for (const [field, text] of [
      ["hint", content.definitionHint ?? ""],
      ["title", title],
    ]) {
      const leaked = leakedWord(content.answer, text, dictionary);
      if (leaked) {
        fail(slug, `${field} contains "${leaked}", which gives away the answer`);
      }
    }
  }

  const spellings = new Map<string, Set<string>>();
  for (const word of [
    ...dictionary,
    ...entries.map(({ content }) => lettersOf(content.answer)),
  ]) {
    const key = sortedLetters(word);
    spellings.set(key, (spellings.get(key) ?? new Set()).add(word));
  }
  const secondSolutions: SecondSolution[] = [];
  for (const { slug, content } of entries) {
    const own = lettersOf(content.answer);
    const american = americanSpelling(own);
    const others = [
      ...new Set([...(spellings.get(sortedLetters(own)) ?? []), ...(american ? [american] : [])]),
    ].filter((word) => word !== own);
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

  const unchecked = entries
    .map(({ content }) => content.answer)
    .filter((answer) => lettersOf(answer).length > longest);

  return { failures, secondSolutions, unchecked };
}
