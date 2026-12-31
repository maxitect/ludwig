import { budget, certify } from "../../src/puzzles/reverse-chess/deep-retro";
import { retroKey } from "../../src/puzzles/reverse-chess/engine";
import { CLASSICS } from "../../src/puzzles/reverse-chess/fixtures/deep-retro-classics";
import { gameEndsAt, matchesRetro } from "../../src/puzzles/reverse-chess/fixtures/replay";
import kept from "../../src/puzzles/reverse-chess/fixtures/deep-retro-kept.json";
import { findGame } from "../../src/puzzles/reverse-chess/game-finder";

/**
 * T336. Looks for a legal game to a position. Several settings are tried in turn, each with its own budget.
 *   tsx scripts/dev/deep-retro-find.ts <number of a published problem | FEN> [seconds per try] [tries] [first seed]
 * For a published problem whose last move the rules settle, the game must end with it.
 *   tsx scripts/dev/deep-retro-find.ts kept [seconds per try]
 */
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

const [target, seconds = "20", tries = "3", first = "1"] = process.argv.slice(2);
if (target === "kept") {
  calibrate(Number(seconds) * 1000);
  process.exit(0);
}
const classic = CLASSICS.find(({ no }) => String(no) === target);
const fen = classic?.fen ?? target;
const settled = classic && certify(fen, 2, budget(20_000)).survivors.length === 1;

/** The finder against positions known to be reachable: how many it manages tells what its failures are worth. */
function calibrate(ms: number) {
  const tried = kept.map(({ fen, survivor }) => {
    const games = [SETTINGS[3], SETTINGS[1], SETTINGS[0]].map((setting) => () =>
      findGame(fen, {
        positions: 1_000_000,
        ms,
        seed: 1,
        ...setting,
        last: (move) => matchesRetro(move, survivor),
      }),
    );
    for (const game of games) {
      const result = game();
      if (result.found) return result.ms;
    }
    return null;
  });
  const times = tried.filter((time) => time !== null).sort((a, b) => a - b);
  console.log(`found ${times.length} of ${tried.length}, median ${times[times.length >> 1]} ms`);
}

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
