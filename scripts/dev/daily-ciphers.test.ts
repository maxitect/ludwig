import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { cipherDailyTypes, type CipherDailyType } from "../../src/config/daily-types";
import { lettersOf } from "../../src/puzzles/_shared/cipher-key/cipher-key";
import { verifyCaesar } from "../../src/puzzles/caesar/verify";
import { keywordAlphabet } from "../../src/puzzles/keyword/derive";
import { verifyKeyword } from "../../src/puzzles/keyword/verify";
import { otherReadingWarnings, verifyPictogramCipher } from "../../src/puzzles/pictogram-cipher/verify";
import { readDictionaryFile } from "../../src/puzzles/word-ladder/dictionary";
import { addDays } from "../../src/utils/london-time";
import { libraryPlaintexts, readPools } from "./daily-cipher-files";
import {
  buildDailies,
  DAYS,
  formatDaily,
  LETTER_BOUNDS,
  MAX_GIVEN_SHARE,
  MIN_GIVEN,
  nearRepeat,
  rotationOf,
  SHIFTS,
  slugOfDaily,
  START,
} from "./daily-ciphers";

type File = {
  typeKey: CipherDailyType;
  name: string;
  meta: { slug: string; title: string; difficulty: number; daily: string };
  content: { plaintext: string; shift?: number; keyword?: string; given?: string[] };
};

const dictionary = new Set(readDictionaryFile(path.resolve("content/words.txt")));
let files: File[] = [];

beforeAll(async () => {
  const names = cipherDailyTypes.flatMap((typeKey) =>
    readdirSync(path.resolve("content", typeKey))
      .filter((name) => name.startsWith("daily-"))
      .map((name) => ({ typeKey, name })),
  );
  files = await Promise.all(
    names.map(async ({ typeKey, name }) => ({
      typeKey,
      name,
      ...(await import(pathToFileURL(path.resolve("content", typeKey, name)).href)),
    })),
  );
  files.sort((a, b) => a.meta.daily.localeCompare(b.meta.daily));
}, 60_000);

describe("the daily cipher files", () => {
  it("cover a year of consecutive dates from the start date, one a day", () => {
    expect(files.map(({ meta }) => meta.daily)).toEqual(
      Array.from({ length: DAYS }, (_, i) => addDays(START, i)),
    );
    expect(DAYS).toBe(365);
  });

  it("follow the weekly rotation, with its grade", () => {
    for (const { typeKey, name, meta } of files) {
      expect({ typeKey, difficulty: meta.difficulty }, name).toEqual(rotationOf(meta.daily));
      expect(name).toBe(`daily-${typeKey}-${meta.daily}.ts`);
      expect(meta.slug).toBe(name.slice(0, -3));
      expect(meta.title).toMatch(/^Daily cipher, \d{1,2} [A-Z][a-z]+$/);
    }
  });

  it("keep every line within its length bounds", () => {
    for (const { typeKey, name, content } of files) {
      const [min, max] = LETTER_BOUNDS[typeKey];
      expect(lettersOf(content.plaintext).length, name).toBeGreaterThanOrEqual(min);
      expect(lettersOf(content.plaintext).length, name).toBeLessThanOrEqual(max);
    }
  });

  it("never repeat a plaintext, or nearly, among themselves or the library", () => {
    const lines = [...libraryPlaintexts(), ...files.map(({ content }) => content.plaintext)];
    const repeats = lines.flatMap((line, i) =>
      lines.slice(0, i).filter((other) => nearRepeat(line, other)).map((other) => [other, line]),
    );
    expect(repeats).toEqual([]);
  });

  it("verify, each with the grade its day asks for", () => {
    for (const { typeKey, name, meta, content } of files) {
      const { plaintext, shift, keyword, given } = content;
      if (typeKey === "caesar") {
        verifyCaesar({ plaintext, shift: shift! });
        expect(SHIFTS[meta.difficulty], name).toContain(shift);
      } else if (typeKey === "keyword") {
        verifyKeyword({ plaintext, keyword: keyword! });
        const moved = [...keywordAlphabet(keyword!)].filter((letter, i) => letter !== String.fromCharCode(97 + i));
        expect(moved.length, `${name} ${keyword}`).toBeGreaterThanOrEqual(20);
      } else {
        verifyPictogramCipher({ plaintext, given: given! });
        expect(otherReadingWarnings({ plaintext, given: given! }, dictionary), name).toEqual([]);
        expect(given!.length, name).toBeGreaterThanOrEqual(MIN_GIVEN[meta.difficulty]);
        expect(given!.length / new Set(lettersOf(plaintext)).size, name).toBeLessThanOrEqual(
          MAX_GIVEN_SHARE[meta.difficulty],
        );
      }
    }
  });

  it("are exactly what the pipeline writes from the lines", () => {
    const { dailies, rejections } = buildDailies({
      pools: readPools(),
      dictionary,
      used: libraryPlaintexts(),
    });
    expect(rejections).toEqual([]);
    expect(dailies).toHaveLength(files.length);
    for (const daily of dailies) {
      const file = path.resolve("content", daily.typeKey, `${slugOfDaily(daily)}.ts`);
      expect(readFileSync(file, "utf8")).toBe(formatDaily(daily));
    }
  }, 60_000);
});

describe("buildDailies", () => {
  const pools = {
    caesar: ["the man who says he saw nothing usually saw the clock."],
    keyword: ["when a witness begins with honestly, i sharpen my pencil."],
    "pictogram-cipher": ["the letter was sent from the same street where it was found"],
  };

  it("re-dates the same lines from another start date", () => {
    const monday = buildDailies({ pools, dictionary, from: "2030-01-07", days: 1 });
    const later = buildDailies({ pools, dictionary, from: "2030-01-14", days: 1 });
    expect(monday.dailies[0]).toMatchObject({ date: "2030-01-07", typeKey: "caesar", difficulty: 1 });
    expect(later.dailies[0].content).toMatchObject({ plaintext: pools.caesar[0] });
  });

  it("rejects a repeated line and one too short to solve by frequency", () => {
    const { rejections } = buildDailies({
      pools: { ...pools, caesar: ["too short to solve.", ...pools.caesar, pools.caesar[0]] },
      dictionary,
      days: 0,
    });
    expect(rejections.map(({ reason }) => reason)).toEqual([
      "15 letters, 40 to 90 are allowed",
      `repeats "${pools.caesar[0]}"`,
    ]);
  });

  it("rejects a pictogram word the dictionary cannot check", () => {
    const { rejections } = buildDailies({
      pools: { ...pools, "pictogram-cipher": ["nobody answers a straightforward question in this house"] },
      dictionary,
      days: 0,
    });
    expect(rejections[0].reason).toContain("straightforward");
  });
});
