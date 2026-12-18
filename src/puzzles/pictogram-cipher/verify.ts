import { readFileSync } from "node:fs";
import path from "node:path";
import { lettersOf } from "../_shared/cipher-key/cipher-key";
import type { Content } from "./schema";

const MIN_LETTERS = 20;
const MIN_DISTINCT_GLYPHS = 8;
const MIN_READABLE_WORD = 3;
const MAX_UNKNOWN_IN_WORD = 2;
const MIN_DICTIONARY_WORD = 3;
const MAX_DICTIONARY_WORD = 9;

let dictionary: Set<string> | undefined;

function loadDictionary() {
  dictionary ??= new Set(
    readFileSync(path.join(process.cwd(), "content/words.txt"), "utf8")
      .split("\n")
      .filter(Boolean),
  );
  return dictionary;
}

const byLength = new WeakMap<Set<string>, Map<number, string[]>>();

function wordsOfLength(dict: Set<string>, length: number) {
  let groups = byLength.get(dict);
  if (!groups) {
    groups = new Map();
    for (const word of dict) {
      const group = groups.get(word.length);
      if (group) group.push(word);
      else groups.set(word.length, [word]);
    }
    byLength.set(dict, groups);
  }
  return groups.get(length) ?? [];
}

/**
 * Dictionary words other than `word` that the same glyph pattern also fits. Given letters stay in
 * place. An unknown glyph that occurs only in this word is free: it may be any letter that no other
 * glyph in the message uses and no given glyph is, one letter throughout the word and a different
 * letter for each such glyph. Every other unknown glyph is pinned to its letter by the rest of the
 * message.
 */
function otherReadings(
  word: string,
  words: string[],
  given: Set<string>,
  dict: Set<string>,
) {
  const elsewhere = new Set(
    words.filter((other) => other !== word).flatMap((other) => [...other]),
  );
  const unknown = new Set([...word].filter((letter) => !given.has(letter)));
  const free = new Set([...unknown].filter((letter) => !elsewhere.has(letter)));
  if (free.size === 0) return [];
  const used = new Set([...elsewhere, ...word]);
  const taken = new Set([...used].filter((letter) => !free.has(letter)));
  const readings: string[] = [];
  for (const candidate of wordsOfLength(dict, word.length)) {
    if (candidate === word) continue;
    const assigned = new Map<string, string>();
    const letters = new Set<string>();
    const fits = [...word].every((glyph, i) => {
      const letter = candidate[i];
      if (given.has(glyph) || !free.has(glyph)) return letter === glyph;
      const previous = assigned.get(glyph);
      if (previous !== undefined) return previous === letter;
      if (taken.has(letter) || given.has(letter) || letters.has(letter)) {
        return false;
      }
      assigned.set(glyph, letter);
      letters.add(letter);
      return true;
    });
    if (fits) readings.push(candidate);
  }
  return readings;
}

/**
 * Glyphs the player can work out. Starting from the given letters, a word is readable when it has
 * at least three letters, at most two unknown glyphs and at least half its letters known: the known
 * letters then pin the rest down. A readable word gives away its unknown glyphs, and the rule repeats
 * until nothing changes.
 */
function inferable(words: string[], given: Iterable<string>) {
  const known = new Set(given);
  let changed = true;
  while (changed) {
    changed = false;
    for (const word of words) {
      if (word.length < MIN_READABLE_WORD) continue;
      const unknown = new Set([...word].filter((letter) => !known.has(letter)));
      const knownCount = [...word].filter((letter) => known.has(letter)).length;
      if (
        unknown.size > 0 &&
        unknown.size <= MAX_UNKNOWN_IN_WORD &&
        knownCount * 2 >= word.length
      ) {
        unknown.forEach((letter) => known.add(letter));
        changed = true;
      }
    }
  }
  return known;
}

/**
 * The message is long enough and varied enough, the given glyphs are real and used, every other
 * glyph in the message can be inferred from the given ones by reading words. The glyph-to-letter
 * mapping is global, so the plaintext fixes every glyph and the only answer is the message itself.
 */
export function verifyPictogramCipher({ plaintext, given }: Content) {
  const letters = lettersOf(plaintext);
  const distinct = new Set(letters);
  if (letters.length < MIN_LETTERS) {
    throw new Error(
      `the plaintext has ${letters.length} letters, at least ${MIN_LETTERS} are needed`,
    );
  }
  if (distinct.size < MIN_DISTINCT_GLYPHS) {
    throw new Error(
      `the plaintext uses ${distinct.size} distinct glyphs, at least ${MIN_DISTINCT_GLYPHS} are needed`,
    );
  }
  if (new Set(given).size !== given.length) {
    throw new Error("a given glyph is listed twice");
  }
  const unused = given.filter((letter) => !distinct.has(letter));
  if (unused.length) {
    throw new Error(
      `given glyph(s) ${unused.join(", ")} do not occur in the message`,
    );
  }
  if (given.length >= distinct.size) {
    throw new Error("every glyph is given, so nothing is left to solve");
  }
  const known = inferable(plaintext.split(" "), given);
  const stuck = [...distinct].filter((letter) => !known.has(letter));
  if (stuck.length) {
    throw new Error(
      `glyph(s) for ${stuck.join(", ")} cannot be inferred from the given glyphs`,
    );
  }
}

/**
 * Advisory: for each word of 3 to 9 letters in the dictionary, the other dictionary words the same
 * glyph pattern also fits. It does not fail verification; the owner judges which readings are real.
 */
export function otherReadingWarnings(
  { plaintext, given }: Content,
  dict: Set<string> = loadDictionary(),
) {
  const words = plaintext.split(" ");
  const warnings: string[] = [];
  for (const word of new Set(words)) {
    if (
      word.length < MIN_DICTIONARY_WORD ||
      word.length > MAX_DICTIONARY_WORD ||
      !dict.has(word)
    ) {
      continue;
    }
    const others = otherReadings(word, words, new Set(given), dict);
    if (others.length) {
      warnings.push(`"${word}" also reads as: ${others.join(", ")}`);
    }
  }
  return warnings;
}
