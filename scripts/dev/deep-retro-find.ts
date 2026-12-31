import { budget, certify } from "../../src/puzzles/reverse-chess/deep-retro";
import { retroKey } from "../../src/puzzles/reverse-chess/engine";
import { CLASSICS } from "../../src/puzzles/reverse-chess/fixtures/deep-retro-classics";
import { gameEndsAt, matchesRetro } from "../../src/puzzles/reverse-chess/fixtures/replay";
import { findGame } from "../../src/puzzles/reverse-chess/game-finder";

/**
 * T336. Looks for a legal game to a position. Several settings are tried in turn, each with its own budget.
 *   tsx scripts/dev/deep-retro-find.ts <number of a published problem | FEN> [seconds per try] [tries] [first seed]
 * For a published problem whose last move the rules settle, the game must end with it.
 */
const [target, seconds = "20", tries = "3", first = "1"] = process.argv.slice(2);
const classic = CLASSICS.find(({ no }) => String(no) === target);
const fen = classic?.fen ?? target;
const settled = classic && certify(fen, 2, budget(20_000)).survivors.length === 1;

/** Seed n takes setting (n - 1) modulo their number. No one of them does best on every position. */
const SETTINGS = [
  { lengthWeight: 0.02, noise: 2, spread: 1, weights: { shut: 0 }, second: 3_000 },
  // Charges for every unit still off the board from the first: better where little needs unlocking.
  { lengthWeight: 0.1, noise: 1, spread: 0, weights: { missing: 7, crossed: 0, shut: 0 }, second: 3_000 },
  { lengthWeight: 0.02, noise: 2, spread: 1 },
  { lengthWeight: 0, noise: 8, spread: 1 },
  { lengthWeight: 0.1, noise: 1, spread: 0, weights: { missing: 7 } },
  { lengthWeight: 0.02, noise: 3, spread: 4 },
];

for (let i = 0; i < Number(tries); i += 1) {
  const seed = Number(first) + i;
  const setting = SETTINGS[(seed - 1) % SETTINGS.length];
  const result = findGame(fen, {
    positions: 3_000_000,
    ms: Number(seconds) * 1000,
    seed,
    ...setting,
    last: settled ? (move) => matchesRetro(move, classic.published) : undefined,
  });
  if (result.found) {
    const end = gameEndsAt(result.moves, fen);
    console.log(JSON.stringify({ target, seed, ...setting, found: true, ms: result.ms, expanded: result.expanded, plies: result.moves.length, end: end.fen, last: settled ? retroKey(end.last) : undefined, moves: result.moves.join(" ") }));
    break;
  }
  console.log(JSON.stringify({ target, seed, ...setting, ...result }));
}
