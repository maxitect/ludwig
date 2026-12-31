import { readFileSync } from "node:fs";
import { Chess } from "chess.js";
import {
  checkGame,
  emptyTally,
} from "../../src/puzzles/reverse-chess/fixtures/replay";
import { mulberry32 } from "../../src/puzzles/_shared/prng";

/**
 * T328. The soundness property test at scale: every rule must accept the true prior at every ply.
 *   tsx scripts/dev/deep-retro-sound.ts games <games.txt> [from] [to]
 *   tsx scripts/dev/deep-retro-sound.ts random <games> <seed>
 */

/** Random legal play that leans on captures and promotions, so that odd material turns up. */
function randomGame(random: () => number) {
  const chess = new Chess();
  const moves: string[] = [];
  while (moves.length < 220 && !chess.isGameOver()) {
    const all = chess.moves({ verbose: true });
    const sharp = all.filter((m) => m.captured || m.promotion);
    const pool = sharp.length && random() < 0.35 ? sharp : all;
    const move = pool[Math.floor(random() * pool.length)];
    chess.move(move);
    moves.push(move.lan);
  }
  return moves;
}

const [mode, source, first, last] = process.argv.slice(2);
const tally = emptyTally();
const started = performance.now();
let games: string[][];
if (mode === "games") {
  games = readFileSync(source, "utf8")
    .trim()
    .split("\n")
    .slice(Number(first ?? 0), last ? Number(last) : undefined)
    .map((line) => line.split(" "));
} else if (mode === "random") {
  const random = mulberry32(Number(first));
  games = Array.from({ length: Number(source) }, () => randomGame(random));
} else {
  throw new Error("usage: deep-retro-sound.ts games|random …");
}
for (const game of games) {
  checkGame(game, tally, { stepEvery: 5, historyEvery: 25 });
}
console.log(
  JSON.stringify({
    ...tally,
    rejections: tally.rejections.length,
    first: tally.rejections.slice(0, 8),
    minutes: Number(((performance.now() - started) / 60000).toFixed(1)),
  }),
);
