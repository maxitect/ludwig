import {
  type Difficulty,
  generateGraded,
  type GeneratorVersions,
} from "../_shared/generate/pipeline";
import { readCommonWordsFile, readDictionaryFile } from "./dictionary";
import type { Content } from "./schema";

const MAX_CANDIDATES = 200;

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

export type Graph = {
  words: string[];
  index: Map<string, number>;
  next: number[][];
};

/** Words one letter apart, found by bucketing each word under every pattern with one letter masked. */
function buildGraph(words: string[]): Graph {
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

/** Breadth-first distances and parents from `from`, in index order so ties break the same way every run. */
function bfs({ next }: Graph, from: number, maxDepth = Infinity) {
  const distance = new Map<number, number>([[from, 0]]);
  const parent = new Map<number, number>();
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const at = queue[head];
    const depth = distance.get(at)!;
    if (depth >= maxDepth) continue;
    for (const to of next[at]) {
      if (distance.has(to)) continue;
      distance.set(to, depth + 1);
      parent.set(to, at);
      queue.push(to);
    }
  }
  return { distance, parent };
}

/** The steps of the shortest ladder between two words of one graph, or null when there is none. */
export function shortestSteps(graph: Graph, from: string, to: string) {
  const a = graph.index.get(from);
  const b = graph.index.get(to);
  if (a === undefined || b === undefined) return null;
  return bfs(graph, a).distance.get(b) ?? null;
}

/**
 * Version 1: a start word, then a breadth-first search over the common words only, so every rung
 * is common. The end word is a common word whose shortest common ladder has the steps the
 * difficulty asks for, and the candidate is kept only when the whole dictionary has no shorter
 * ladder either.
 */
function generateV1(seed: string, difficulty: Difficulty) {
  const { lengths, steps } = ladderShape[difficulty];
  return generateGraded(seed, difficulty, MAX_CANDIDATES, (rng) => {
    const length = lengths[Math.floor(rng() * lengths.length)];
    const { common, full } = ladderGraphs(length);
    const start = Math.floor(rng() * common.words.length);
    const { distance, parent } = bfs(common, start, steps[1]);
    const ends = [...distance]
      .filter(([, away]) => away >= steps[0])
      .map(([end]) => end)
      .sort((a, b) => a - b);
    if (!ends.length) return null;
    const end = ends[Math.floor(rng() * ends.length)];
    const startWord = common.words[start];
    const endWord = common.words[end];
    if (shortestSteps(full, startWord, endWord) !== distance.get(end)) {
      return null;
    }
    const rungs: string[] = [];
    for (let at = parent.get(end)!; at !== start; at = parent.get(at)!) {
      rungs.unshift(common.words[at]);
    }
    return { content: { startWord, endWord, rungs } satisfies Content, difficulty };
  });
}

/** Each version pins one generator. Never edit an entry: add a new version instead. */
export const wordLadderGenerators: GeneratorVersions<Content> = {
  1: generateV1,
};
