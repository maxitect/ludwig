import { difficulties } from "../../src/puzzles/_shared/generate/pipeline";
import { wordLadderGenerators } from "../../src/puzzles/word-ladder/generate";

const N = Number(process.argv[2] ?? 80);
const started = performance.now();
for (const difficulty of difficulties) {
  const t0 = performance.now();
  let attempts = 0;
  const samples: string[] = [];
  for (let i = 0; i < N; i++) {
    const { content, attempts: a } = wordLadderGenerators[1](`bench-${i}`, difficulty);
    attempts += a;
    if (i < 3) samples.push([content.startWord, ...content.rungs, content.endWord].join(">"));
  }
  console.log(`d${difficulty}: ${((performance.now() - t0) / N).toFixed(1)} ms each, ${attempts / N} candidates avg; ${samples.join(" | ")}`);
}
console.log(`total ${(performance.now() - started).toFixed(0)} ms`);
