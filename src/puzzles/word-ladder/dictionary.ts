import { readFileSync } from "node:fs";
import path from "node:path";

const readLines = (file: string) =>
  readFileSync(file, "utf8").split("\n").filter(Boolean);

/** The dictionary lines of `content/words.txt`, in file order. For scripts only: never import this from client code. */
export function readDictionaryFile(
  file = path.join(process.cwd(), "content", "words.txt"),
) {
  return readLines(file);
}

/** The common words of `content/common-words.txt`, sorted: the only words a generated ladder is built from. */
export function readCommonWordsFile(
  file = path.join(process.cwd(), "content", "common-words.txt"),
) {
  return readLines(file);
}
