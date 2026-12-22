import { lettersOf } from "../../src/puzzles/_shared/cipher-key/cipher-key";
import { hashSeed, mulberry32 } from "../../src/puzzles/_shared/prng";
import { keywordAlphabet } from "../../src/puzzles/keyword/derive";
import { verifyCaesar } from "../../src/puzzles/caesar/verify";
import { verifyKeyword } from "../../src/puzzles/keyword/verify";
import {
  otherReadingWarnings,
  verifyPictogramCipher,
} from "../../src/puzzles/pictogram-cipher/verify";
import type { CipherDailyType } from "../../src/config/daily-types";
import { addDays } from "../../src/utils/london-time";

/** The first daily's date. Moving it re-dates every line without rewriting any. */
export const START = "2026-12-24";
export const DAYS = 365;

/** By `getUTCDay`, Sunday first: Caesar early in the week, keyword midweek, pictogram at the weekend. */
const ROTATION: readonly { typeKey: CipherDailyType; difficulty: number }[] = [
  { typeKey: "pictogram-cipher", difficulty: 5 },
  { typeKey: "caesar", difficulty: 1 },
  { typeKey: "caesar", difficulty: 2 },
  { typeKey: "keyword", difficulty: 2 },
  { typeKey: "keyword", difficulty: 3 },
  { typeKey: "keyword", difficulty: 4 },
  { typeKey: "pictogram-cipher", difficulty: 4 },
];

export const rotationOf = (date: string) =>
  ROTATION[new Date(`${date}T00:00:00Z`).getUTCDay()];

export const LETTER_BOUNDS: Record<CipherDailyType, readonly [number, number]> = {
  caesar: [40, 90],
  keyword: [40, 90],
  "pictogram-cipher": [40, 70],
};

/** Monday's shift is a small step either way round the alphabet; Tuesday's is anything further. */
export const SHIFTS: Record<number, readonly number[]> = {
  1: [1, 2, 3, 4, 5, 21, 22, 23, 24, 25],
  2: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
};

export const KEYWORDS = [
  "lantern", "whisper", "inkstand", "pocket", "monocle", "satchel", "harbour", "kettle",
  "quarry", "thimble", "gazette", "curtain", "biscuit", "muffler", "orchard", "vicarage",
  "footpath", "puzzle", "notebook", "sparrow", "jigsaw", "rainfall", "chimney", "bicycle",
  "umbrella", "mystery", "sleuth", "parlour", "hedgerow", "velvet", "kipper", "drizzle",
  "warrant", "splinter", "magpie", "cobweb", "ledger", "sundial", "toffee", "windmill",
  "plimsoll", "greyhound", "marmalade", "signpost", "skylight", "rhubarb", "quilted", "bramble",
];

/** A Saturday gets this many letters more than the fewest that pin the message down. */
const SATURDAY_EXTRA = 2;
/** The fewest letters given on each pictogram day, however few would pin the message down. */
export const MIN_GIVEN: Record<number, number> = { 4: 7, 5: 5 };
/** The largest share of a line's glyphs that may be given on each pictogram day. */
export const MAX_GIVEN_SHARE: Record<number, number> = { 4: 0.65, 5: 0.5 };

const STOP_WORDS = new Set(
  "a an and are as at be been but by can do for from had has have he her his i if in is it its me my never no not of on one or our she so than that the their them then there they this to too was we were what when who will with you your".split(" "),
);
const wordsOf = (line: string) => line.toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g) ?? [];
const contentWords = (line: string) => new Set(wordsOf(line).filter((word) => !STOP_WORDS.has(word)));
const runsOf = (line: string) => {
  const words = wordsOf(line);
  return new Set(words.slice(3).map((_, i) => words.slice(i, i + 4).join(" ")));
};

/** Two lines repeat each other when they share four words running, or half of all their content words. */
export function nearRepeat(a: string, b: string) {
  if (lettersOf(a) === lettersOf(b)) return true;
  if (!runsOf(a).isDisjointFrom(runsOf(b))) return true;
  const [first, second] = [contentWords(a), contentWords(b)];
  const shared = first.intersection(second).size;
  return shared >= 3 && shared / first.union(second).size >= 0.5;
}

export const parseLines = (text: string) =>
  text.split("\n").map((line) => line.trim()).filter((line) => line && !line.startsWith("#"));

const distinctLetters = (line: string) => new Set(lettersOf(line)).size;

function passes(plaintext: string, given: string[], dictionary: Set<string>) {
  try {
    verifyPictogramCipher({ plaintext, given });
  } catch {
    return false;
  }
  return otherReadingWarnings({ plaintext, given }, dictionary).length === 0;
}

/**
 * The fewest letters to give so that every glyph can be read and no word has a second reading, found
 * by taking letters away from the whole alphabet of the line, commonest first. Saturday adds two, and
 * each day has a floor.
 */
export function chooseGiven(plaintext: string, difficulty: number, dictionary: Set<string>) {
  const lengths = new Set(plaintext.split(" ").map((word) => word.length));
  const sameLength = new Set([...dictionary].filter((word) => lengths.has(word.length)));
  const letters = lettersOf(plaintext);
  const count = (letter: string) => [...letters].filter((other) => other === letter).length;
  const byFrequency = [...new Set(letters)].sort((a, b) => count(b) - count(a) || a.localeCompare(b));
  // All letters but one, the rarest that can be left out: a puzzle with nothing to solve does not verify.
  const hidden = byFrequency.toReversed().find((letter) =>
    passes(plaintext, byFrequency.filter((other) => other !== letter), sameLength),
  );
  if (!hidden) return null;
  let given = byFrequency.filter((letter) => letter !== hidden);
  for (const letter of byFrequency) {
    const without = given.filter((other) => other !== letter);
    if (without.length && passes(plaintext, without, sameLength)) given = without;
  }
  const target = Math.max(given.length + (difficulty === 4 ? SATURDAY_EXTRA : 0), MIN_GIVEN[difficulty]);
  const spare = byFrequency.filter((letter) => !given.includes(letter));
  given = [...given, ...spare.slice(0, target - given.length)];
  return given.sort();
}

/** Why a line cannot be a daily of this type, or null. */
export function lineProblem(
  typeKey: CipherDailyType,
  line: string,
  dictionary: Set<string>,
) {
  const [min, max] = LETTER_BOUNDS[typeKey];
  const count = lettersOf(line).length;
  if (count < min || count > max) return `${count} letters, ${min} to ${max} are allowed`;
  if (typeKey !== "pictogram-cipher") {
    return /^[a-z .,;:'!?-]+$/.test(line) ? null : "lowercase letters and plain punctuation only";
  }
  if (!/^[a-z]+( [a-z]+)*$/.test(line)) return "lowercase words with single spaces only";
  const unchecked = line.split(" ").filter((word) => word.length > 2 && !dictionary.has(word));
  return unchecked.length
    ? `the dictionary cannot rule out a second reading of ${unchecked.join(", ")}`
    : null;
}

export type CipherDaily = {
  date: string;
  typeKey: CipherDailyType;
  difficulty: number;
  content:
    | { plaintext: string; shift: number }
    | { plaintext: string; keyword: string }
    | { plaintext: string; given: string[] };
};

type Options = {
  /** Each type's lines, in the order they are to be used. */
  pools: Record<CipherDailyType, string[]>;
  dictionary: Set<string>;
  /** Plaintexts already in the library, which no daily may repeat. */
  used?: string[];
  from?: string;
  days?: number;
};

/**
 * Dates the pools' lines in rotation, stopping at the first day whose pool has run out. Each date's
 * puzzle depends only on the lines, their order and the start date. Lines that cannot be used are
 * returned as rejections and take no date.
 */
export function buildDailies({ pools, dictionary, used = [], from = START, days = DAYS }: Options) {
  const rejections: { typeKey: CipherDailyType; line: string; reason: string }[] = [];
  const seen = [...used];
  const usable = (typeKey: CipherDailyType) =>
    pools[typeKey].filter((line) => {
      const repeated = seen.find((other) => nearRepeat(line, other));
      const reason = repeated ? `repeats "${repeated}"` : lineProblem(typeKey, line, dictionary);
      if (reason) rejections.push({ typeKey, line, reason });
      else seen.push(line);
      return !reason;
    });
  const queues = {
    caesar: usable("caesar"),
    keyword: usable("keyword"),
    "pictogram-cipher": usable("pictogram-cipher"),
  };

  const dates = Array.from({ length: days }, (_, i) => addDays(from, i));
  // Within one week the keyword line using least of the alphabet goes on Wednesday, the most on Friday.
  const weeks = Map.groupBy(
    dates.filter((date) => rotationOf(date).typeKey === "keyword"),
    (date) => addDays(date, -new Date(`${date}T00:00:00Z`).getUTCDay()),
  );
  const keywordLines = new Map<string, string>();
  const keywordQueue = [...queues.keyword];
  for (const week of weeks.values()) {
    const lines = keywordQueue
      .splice(0, week.length)
      .sort((a, b) => distinctLetters(a) - distinctLetters(b));
    lines.forEach((line, i) => keywordLines.set(week[i], line));
  }

  /** The next line whose given letters leave enough to solve on a day of this difficulty. */
  const nextPictogram = (difficulty: number) => {
    for (;;) {
      const plaintext = queues["pictogram-cipher"].shift();
      if (plaintext === undefined) return null;
      const given = chooseGiven(plaintext, difficulty, dictionary);
      const share = given ? given.length / distinctLetters(plaintext) : 1;
      if (given && share <= MAX_GIVEN_SHARE[difficulty]) return { plaintext, given };
      rejections.push({
        typeKey: "pictogram-cipher",
        line: plaintext,
        reason: `needs ${given ? `${Math.round(share * 100)}%` : "all"} of its letters given on a difficulty ${difficulty} day`,
      });
    }
  };

  const dailies: CipherDaily[] = [];
  let keywordIndex = 0;
  for (const date of dates) {
    const { typeKey, difficulty } = rotationOf(date);
    let content: CipherDaily["content"];
    if (typeKey === "caesar") {
      const plaintext = queues.caesar.shift();
      if (plaintext === undefined) break;
      const shifts = SHIFTS[difficulty];
      const shift = shifts[Math.floor(mulberry32(hashSeed(date))() * shifts.length)];
      verifyCaesar({ plaintext, shift });
      content = { plaintext, shift };
    } else if (typeKey === "keyword") {
      const plaintext = keywordLines.get(date);
      if (plaintext === undefined) break;
      const keyword = KEYWORDS[keywordIndex++ % KEYWORDS.length];
      verifyKeyword({ plaintext, keyword });
      content = { plaintext, keyword };
    } else {
      const next = nextPictogram(difficulty);
      if (!next) break;
      content = next;
    }
    dailies.push({ date, typeKey, difficulty, content });
  }
  return { dailies, rejections };
}

/** Keyword alphabets that leave most letters where they were give the game away. */
export const movedLetters = (keyword: string) =>
  [...keywordAlphabet(keyword)].filter((letter, i) => letter !== "abcdefghijklmnopqrstuvwxyz"[i]).length;

const titleDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

export const slugOfDaily = ({ typeKey, date }: Pick<CipherDaily, "typeKey" | "date">) =>
  `daily-${typeKey}-${date}`;

export const metaOfDaily = (daily: CipherDaily) => ({
  slug: slugOfDaily(daily),
  title: `Daily cipher, ${titleDate.format(new Date(`${daily.date}T00:00:00Z`))}`,
  difficulty: daily.difficulty,
  daily: daily.date,
});

export function formatDaily(daily: CipherDaily) {
  const { slug, title, difficulty, daily: date } = metaOfDaily(daily);
  const fields = Object.entries(daily.content)
    .map(([key, value]) => `  ${key}: ${JSON.stringify(value).replaceAll('","', '", "')},`)
    .join("\n");
  return `import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/${daily.typeKey}/schema";

export const meta = {
  slug: ${JSON.stringify(slug)},
  title: ${JSON.stringify(title)},
  difficulty: ${difficulty},
  daily: ${JSON.stringify(date)},
} satisfies ContentMeta;

export const content = {
${fields}
} satisfies Content;
`;
}
