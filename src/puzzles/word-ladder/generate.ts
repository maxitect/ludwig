import {
  type Difficulty,
  type GeneratorVersions,
  seedRng,
} from "../_shared/generate/pipeline";
import { readCommonWordsFile, readDictionaryFile } from "./dictionary";
import type { Content } from "./schema";

/** Word lengths and the steps (rungs plus one) of the shortest ladder, per difficulty. */
export const ladderShape: Readonly<
  Record<Difficulty, { lengths: number[]; steps: [number, number] }>
> = {
  1: { lengths: [3, 4], steps: [3, 4] },
  2: { lengths: [4], steps: [4, 5] },
  3: { lengths: [4, 5], steps: [5, 6] },
  4: { lengths: [5], steps: [6, 8] },
  5: { lengths: [5, 6], steps: [7, 9] },
};

/** Words one letter apart, found by bucketing each word under every pattern with one letter masked. */
function buildGraph(words: string[]) {
  const sorted = [...new Set(words)].sort();
  const buckets = new Map<string, number[]>();
  sorted.forEach((word, i) => {
    for (let p = 0; p < word.length; p++) {
      const key = `${word.slice(0, p)}_${word.slice(p + 1)}`;
      const bucket = buckets.get(key);
      if (bucket) bucket.push(i);
      else buckets.set(key, [i]);
    }
  });
  const next = sorted.map(() => new Set<number>());
  for (const bucket of buckets.values()) {
    for (const a of bucket) for (const b of bucket) if (a !== b) next[a].add(b);
  }
  return {
    words: sorted,
    index: new Map(sorted.map((word, i) => [word, i])),
    next: next.map((set) => [...set].sort((a, b) => a - b)),
  };
}

type Graph = ReturnType<typeof buildGraph>;

/** Breadth-first steps and parents from `from` (-1 where no ladder reaches), in index order so ties break the same way every run. */
function bfs({ next }: Graph, from: number) {
  const steps = new Int16Array(next.length).fill(-1);
  const parent = new Int32Array(next.length).fill(-1);
  steps[from] = 0;
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const at = queue[head];
    for (const to of next[at]) {
      if (steps[to] >= 0) continue;
      steps[to] = steps[at] + 1;
      parent[to] = at;
      queue.push(to);
    }
  }
  return { steps, parent };
}

/** The steps of the shortest ladder between two words of one graph, or null when there is none. */
export function shortestSteps(graph: Graph, from: string, to: string) {
  const a = graph.index.get(from);
  const b = graph.index.get(to);
  if (a === undefined || b === undefined) return null;
  const steps = bfs(graph, a).steps[b];
  return steps < 0 ? null : steps;
}

const graphs = new Map<number, { common: Graph; full: Graph }>();

/** Adjacency is computed once per word length and shared by every puzzle of the run. */
export function ladderGraphs(length: number) {
  let found = graphs.get(length);
  if (!found) {
    const ofLength = (word: string) => word.length === length;
    found = {
      common: buildGraph(readCommonWordsFile().filter(ofLength)),
      full: buildGraph(readDictionaryFile().filter(ofLength)),
    };
    graphs.set(length, found);
  }
  return found;
}

/**
 * Every pair of common words a difficulty can draw: its shortest ladder through common words has
 * the difficulty's steps and is also the shortest through the whole dictionary. In word order.
 */
function listFairPairs(difficulty: Difficulty) {
  const { lengths, steps } = ladderShape[difficulty];
  return lengths.flatMap((length) => {
    const { common, full } = ladderGraphs(length);
    const inFull = common.words.map((word) => full.index.get(word));
    return common.words.flatMap((_, a) => {
      const from = inFull[a];
      if (from === undefined) return [];
      const commonSteps = bfs(common, a).steps;
      const fullSteps = bfs(full, from).steps;
      const pairs: { common: Graph; a: number; b: number }[] = [];
      for (let b = a + 1; b < common.words.length; b++) {
        const to = inFull[b];
        const count = commonSteps[b];
        if (count < steps[0] || count > steps[1]) continue;
        if (to !== undefined && fullSteps[to] === count) {
          pairs.push({ common, a, b });
        }
      }
      return pairs;
    });
  });
}

const pools = new Map<Difficulty, ReturnType<typeof listFairPairs>>();

/** The fair pairs of a difficulty, listed once per run. */
export function fairPairs(difficulty: Difficulty) {
  let pool = pools.get(difficulty);
  if (!pool) {
    pool = listFairPairs(difficulty);
    pools.set(difficulty, pool);
  }
  return pool;
}

/**
 * Version 1: one draw from the difficulty's fair pairs, each as likely as the next, so every seed
 * yields a puzzle. The stored rungs are a shortest ladder through the common words, which no
 * ladder through the whole dictionary beats.
 *
 * `content/words.txt` and `content/common-words.txt` are inputs: changing their 3 to 6 letter
 * words changes what this version generates.
 */
function generateV1(seed: string, difficulty: Difficulty) {
  const rng = seedRng(seed, difficulty);
  const pool = fairPairs(difficulty);
  if (!pool.length) {
    throw new Error(`no difficulty ${difficulty} word ladder exists`);
  }
  const { common, a, b } = pool[Math.floor(rng() * pool.length)];
  const [start, end] = rng() < 0.5 ? [a, b] : [b, a];
  const { parent } = bfs(common, start);
  const rungs: string[] = [];
  for (let at = parent[end]; at !== start; at = parent[at]) {
    rungs.unshift(common.words[at]);
  }
  const content: Content = {
    startWord: common.words[start],
    endWord: common.words[end],
    rungs,
  };
  return { content, attempts: 1 };
}

/** Each version pins one generator. Never edit an entry: add a new version instead. */
export const wordLadderGenerators: GeneratorVersions<Content> = {
  1: generateV1,
};
