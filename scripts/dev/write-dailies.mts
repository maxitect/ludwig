import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { gridWords, leakedWord } from "../../src/puzzles/crossword/standards";
import { clueKey } from "../../src/puzzles/crossword/verify-set";
import { formatMiniFile, parseClues } from "./fill-crossword";

const { values } = parseArgs({
  options: { skeletons: { type: "string" }, clues: { type: "string" } },
});
if (!values.skeletons || !values.clues) {
  console.error(
    "usage: tsx scripts/dev/write-dailies.mts --skeletons <dir from fill-dailies> --clues <file>\n" +
      "clues file: a `== <date> | <slug> | <Title>` line per puzzle, then `ANSWER: clue` lines",
  );
  process.exit(1);
}

const clueText = readFileSync(path.resolve(values.clues), "utf8");
const rewriting = new Set(
  [...clueText.matchAll(/^== [^|]*\|\s*([^|\s]+)\s*\|/gm)].map(([, slug]) => `${slug}.ts`),
);
const taken = new Map<string, string>();
const takenTitles = new Set<string>();
for (const name of readdirSync(path.resolve("content/crossword")).filter((f) => f.endsWith(".ts") && !rewriting.has(f))) {
  const text = readFileSync(path.resolve("content/crossword", name), "utf8");
  for (const [, clue] of text.matchAll(/clueText: "((?:[^"\\]|\\.)*)"/g)) {
    taken.set(clueKey(clue), name);
  }
  const title = text.match(/title: "([^"]*)"/)?.[1];
  if (title) takenTitles.add(title.toLowerCase());
}
let problems = 0;

const sections = clueText
  .split(/^== /m)
  .filter((part) => part.trim());
for (const section of sections) {
  const [header, ...rest] = section.split("\n");
  const [date, slug, title] = header.split("|").map((part) => part.trim());
  const skeleton = path.resolve(values.skeletons, `${date}.ts`);
  const { meta, content } = await import(skeleton);
  const clues = parseClues(rest.join("\n"));
  for (const answer of gridWords(content.cells)) {
    if (!clues.get(answer)) {
      problems++;
      console.log(`${date} ${answer}: no clue`);
    }
  }
  const mine = new Map<string, string>();
  for (const [answer, text] of clues) {
    const key = clueKey(text);
    const leak = leakedWord([answer], text);
    if (leak) {
      problems++;
      console.log(`${date} ${answer}: "${text}" contains "${leak}", which is or shares a root with the answer`);
    }
    if (taken.has(key) || mine.has(key)) {
      problems++;
      console.log(`${date} ${answer}: "${text}" repeats a clue of ${taken.get(key) ?? mine.get(key)}`);
    }
    mine.set(key, `${slug} ${answer}`);
  }
  if (takenTitles.has(title.toLowerCase())) {
    problems++;
    console.log(`${date}: title "${title}" is taken`);
  }
  const leaked = leakedWord(gridWords(content.cells), title, true);
  if (leaked) {
    problems++;
    console.log(`${date}: title "${title}" gives away ${leaked}`);
  }
  const file = formatMiniFile({
    slug,
    title,
    difficulty: meta.difficulty,
    daily: date,
    cells: content.cells,
    clues,
  });
  writeFileSync(path.resolve("content/crossword", `${slug}.ts`), file);
  for (const [key, from] of mine) taken.set(key, from);
  takenTitles.add(title.toLowerCase());
  console.log(`${date} ${slug}`);
}
process.exit(problems ? 1 : 0);
