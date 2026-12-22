/** Dates the lines of `daily-cipher-lines/` into `content/`, replacing every daily cipher there. */
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cipherDailyTypes } from "../../src/config/daily-types";
import { readDictionaryFile } from "../../src/puzzles/word-ladder/dictionary";
import { buildDailies, formatDaily, slugOfDaily, DAYS, START } from "./daily-ciphers";
import { libraryPlaintexts, readPools } from "./daily-cipher-files";

const dictionary = new Set(readDictionaryFile(path.resolve("content/words.txt")));
const { dailies, rejections } = buildDailies({
  pools: readPools(),
  dictionary,
  used: libraryPlaintexts(),
});

for (const typeKey of cipherDailyTypes) {
  const dir = path.resolve("content", typeKey);
  for (const name of readdirSync(dir).filter((file) => file.startsWith(`daily-${typeKey}-`))) {
    rmSync(path.join(dir, name));
  }
}
for (const daily of dailies) {
  writeFileSync(path.resolve("content", daily.typeKey, `${slugOfDaily(daily)}.ts`), formatDaily(daily));
}
for (const { typeKey, line, reason } of rejections) console.log(`REJECT ${typeKey}: "${line}": ${reason}`);
console.log(
  `${dailies.length}/${DAYS} days from ${START} to ${dailies.at(-1)?.date ?? "-"}; ${rejections.length} lines rejected`,
);
