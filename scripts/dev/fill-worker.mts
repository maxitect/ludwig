import { parentPort } from "node:worker_threads";
import { fillMini, type ListedWord } from "./fill-crossword";

type Job = { seed: number; words: ListedWord[]; avoid: string[]; patterns: number };

parentPort?.on("message", ({ seed, words, avoid, patterns }: Job) => {
  try {
    parentPort?.postMessage({ seed, cells: fillMini(seed, words, new Set(avoid), patterns) });
  } catch {
    parentPort?.postMessage({ seed, cells: undefined });
  }
});
