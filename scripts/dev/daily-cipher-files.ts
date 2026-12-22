import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { cipherDailyTypes, type CipherDailyType } from "../../src/config/daily-types";
import { parseLines } from "./daily-ciphers";

export const readPools = () =>
  Object.fromEntries(
    cipherDailyTypes.map((typeKey) => [
      typeKey,
      parseLines(readFileSync(path.resolve("scripts/dev/daily-cipher-lines", `${typeKey}.txt`), "utf8")),
    ]),
  ) as Record<CipherDailyType, string[]>;

/** The plaintexts of the cipher puzzles that are not dailies. */
export const libraryPlaintexts = () =>
  [...cipherDailyTypes, "book-cipher"].flatMap((typeKey) => {
    const dir = path.resolve("content", typeKey);
    return readdirSync(dir)
      .filter((name) => name.endsWith(".ts") && !name.startsWith("daily-"))
      .flatMap((name) => readFileSync(path.join(dir, name), "utf8").match(/plaintext:\s*\n?\s*"([^"]+)"/)?.[1] ?? []);
  });
