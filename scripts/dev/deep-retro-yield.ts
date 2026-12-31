import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { Chess, type Move } from "chess.js";
import { mulberry32 } from "../../src/puzzles/_shared/prng";
import {
  brokenRule,
  budget,
  hasHistory,
  POSITION_RULES,
  type RuleName,
} from "../../src/puzzles/reverse-chess/deep-retro";
import {
  enumerateRetroSteps,
  retroKey,
} from "../../src/puzzles/reverse-chess/engine";
import { retroOf } from "../../src/puzzles/reverse-chess/fixtures/replay";

/**
 * T328. Looks for positions where the verifier's local rules leave two or more last moves and the deeper rules
 * leave one. Kept positions go to <out> as JSON lines; counts are printed and written to <out>.stats.json.
 *   tsx scripts/dev/deep-retro-yield.ts lichess <games.txt> <minutes> <out> [first] [stride]
 *   tsx scripts/dev/deep-retro-yield.ts forcing <games.txt> <minutes> <out> [first] [stride]
 *   tsx scripts/dev/deep-retro-yield.ts steered <seed> <minutes> <out>
 *   tsx scripts/dev/deep-retro-yield.ts tight <seed> <minutes> <out>
 *   tsx scripts/dev/deep-retro-yield.ts home <seed> <minutes> <out>
 */
const [source, input, minutes, out, first = "0", stride = "1"] =
  process.argv.slice(2);
if (!out) throw new Error("usage: deep-retro-yield.ts <source> <input> <minutes> <out>");

const MAX_DEPTH = 3;
/** Looking back is tried only when the single-position rules leave this few, to save time. `home` needs it raised. */
const MAX_FOR_DEPTH = Number(process.env.MAX_FOR_DEPTH ?? 8);
const DEPTH_BUDGET = 1_500;
const LEVELS = [...POSITION_RULES.map(([name]) => name), "no-earlier-move"];

const stats = {
  games: 0,
  tried: 0,
  localNone: 0,
  localUnique: 0,
  localSeveral: 0,
  tooManyForDepth: 0,
  keptAtDepth: [0, 0, 0, 0],
  keptByDeepestRule: {} as Record<string, number>,
  killsByRule: {} as Record<string, number>,
  msAtDepth: [0, 0, 0, 0],
  runsAtDepth: [0, 0, 0, 0],
  budgetExhausted: 0,
  unsound: 0,
  minutes: 0,
};

const seen = new Set<string>();
const started = performance.now();
const elapsed = () => (performance.now() - started) / 60000;
writeFileSync(out, "");

/** `moves` reach the position; the last of them is the true answer. */
function consider(fen: string, move: Move, moves: string[]) {
  const key = fen.split(" ").slice(0, 4).join(" ");
  if (seen.has(key)) return;
  seen.add(key);
  stats.tried += 1;
  let clock = performance.now();
  const steps = [...enumerateRetroSteps(fen)];
  if (steps.length === 0) stats.localNone += 1;
  if (steps.length === 1) stats.localUnique += 1;
  if (steps.length < 2) return;
  stats.localSeveral += 1;

  const truth = retroKey(retroOf(move));
  const removed: { retro: string; prior: string; rule: RuleName; depth: number }[] = [];
  let survivors = steps.filter(({ retro, prior }) => {
    const rule = brokenRule(prior);
    if (rule) removed.push({ retro: retroKey(retro), prior, rule, depth: 0 });
    return !rule;
  });
  stats.msAtDepth[0] += performance.now() - clock;
  stats.runsAtDepth[0] += 1;

  const memo = new Map<string, boolean>();
  if (survivors.length > MAX_FOR_DEPTH) stats.tooManyForDepth += 1;
  for (
    let depth = 1;
    depth <= MAX_DEPTH && survivors.length > 1 && survivors.length <= MAX_FOR_DEPTH;
    depth += 1
  ) {
    clock = performance.now();
    const limit = budget(DEPTH_BUDGET);
    survivors = survivors.filter(({ retro, prior }) => {
      if (hasHistory(prior, depth, limit, memo)) return true;
      removed.push({ retro: retroKey(retro), prior, rule: "no-earlier-move", depth });
      return false;
    });
    if (limit.spent >= limit.positions) stats.budgetExhausted += 1;
    stats.msAtDepth[depth] += performance.now() - clock;
    stats.runsAtDepth[depth] += 1;
  }

  for (const { rule } of removed) {
    stats.killsByRule[rule] = (stats.killsByRule[rule] ?? 0) + 1;
  }
  if (removed.some(({ retro }) => retro === truth)) {
    stats.unsound += 1;
    console.error(`UNSOUND: the played move was removed: ${fen} ${truth}`);
    return;
  }
  if (survivors.length !== 1) return;

  const depth = Math.max(...removed.map((r) => r.depth));
  const deepest = LEVELS[Math.max(...removed.map((r) => LEVELS.indexOf(r.rule)))];
  stats.keptAtDepth[depth] += 1;
  stats.keptByDeepestRule[deepest] = (stats.keptByDeepestRule[deepest] ?? 0) + 1;
  appendFileSync(
    out,
    `${JSON.stringify({
      source,
      fen,
      answer: move.san,
      survivor: truth,
      candidates: steps.length,
      depth,
      deepest,
      removed,
      moves: moves.join(" "),
    })}\n`,
  );
}

const fenAfter = (chess: Chess) => {
  const fields = chess.fen().split(" ");
  fields[4] = "0";
  return fields.join(" ");
};

/** Real games: every ply from the seventh, or only captures and promotions that give check. */
function replayGames() {
  const games = readFileSync(input, "utf8").trim().split("\n");
  for (let g = Number(first); g < games.length; g += Number(stride)) {
    if (elapsed() > Number(minutes)) return;
    stats.games += 1;
    const chess = new Chess();
    const moves: string[] = [];
    for (const lan of games[g].split(" ")) {
      const move = chess.move({
        from: lan.slice(0, 2),
        to: lan.slice(2, 4),
        promotion: lan[4],
      });
      moves.push(lan);
      if (moves.length < 7) continue;
      const forcing = (move.captured || move.promotion) && chess.inCheck();
      // Forcing positions are those T216 filtered; `lichess` takes every other kind of position.
      if (source === "forcing" ? !forcing : forcing || moves.length % 4 !== 3) continue;
      consider(fenAfter(chess), move, moves);
    }
  }
}

/**
 * Random play towards locked, sparse boards: some pawns (the ones that wall in bishops most often) never move,
 * captures are preferred, and checking moves are preferred a little.
 */
function steered() {
  const random = mulberry32(Number(input));
  const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)];
  const WALLS = ["b2", "d2", "e2", "g2", "b7", "d7", "e7", "g7", "a2", "h2", "a7", "h7", "c2", "f2", "c7", "f7"];
  while (elapsed() <= Number(minutes)) {
    stats.games += 1;
    const chess = new Chess();
    const frozen = new Set(WALLS.filter((_, i) => random() < (i < 8 ? 0.7 : 0.4)));
    const moves: string[] = [];
    while (moves.length < 160 && !chess.isGameOver()) {
      const all = chess.moves({ verbose: true });
      const free = all.filter((m) => !(m.piece === "p" && frozen.has(m.from)));
      const open = free.length ? free : all;
      const captures = open.filter((m) => m.captured);
      const checks = open.filter((m) => m.san.includes("+"));
      const roll = random();
      const move = pick(
        captures.length && roll < 0.55 ? captures : checks.length && roll < 0.7 ? checks : open,
      );
      chess.move(move);
      moves.push(move.lan);
      if (moves.length < 16) continue;
      const pieces = chess.board().flat().filter(Boolean).length;
      // Checks and captures on thinned boards are where few retro moves survive.
      if (chess.inCheck() || (pieces <= 14 && (move.captured || random() < 0.05))) {
        consider(fenAfter(chess), move, moves);
      }
    }
  }
}

/**
 * Short games that trade little and check often: with almost nothing taken, the capture accounting is tight and a
 * piece tray offered to a checking pawn has few answers.
 */
function tight() {
  const random = mulberry32(Number(input));
  const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)];
  while (elapsed() <= Number(minutes)) {
    stats.games += 1;
    const chess = new Chess();
    const moves: string[] = [];
    while (moves.length < 50 && !chess.isGameOver()) {
      const all = chess.moves({ verbose: true });
      const checks = all.filter((m) => m.san.includes("+"));
      const pawns = all.filter((m) => m.piece === "p");
      const quiet = all.filter((m) => !m.captured);
      const roll = random();
      const move = pick(
        checks.length && roll < 0.5
          ? checks
          : pawns.length && roll < 0.7
            ? pawns
            : quiet.length && roll < 0.93
              ? quiet
              : all,
      );
      chess.move(move);
      moves.push(move.lan);
      if (moves.length >= 7 && chess.inCheck()) {
        consider(fenAfter(chess), move, moves);
      }
    }
  }
}

/** Whether the side to move in `fen` has no move of its own to take back, so the last move must have taken what moved. */
function retroStuck(fen: string) {
  const fields = fen.split(" ");
  fields[1] = fields[1] === "w" ? "b" : "w";
  fields[3] = "-";
  const earlier = enumerateRetroSteps(
    fields.join(" "),
    (prior) => !brokenRule(prior),
    true,
  );
  return earlier.next().done === true;
}

/**
 * Games in which both sides stay at home: knights go out and pawns take them. The side to move then often has no
 * move of its own to take back, which is what "no earlier move" needs.
 */
function home() {
  const random = mulberry32(Number(input));
  const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)];
  while (elapsed() <= Number(minutes)) {
    stats.games += 1;
    const chess = new Chess();
    const moves: string[] = [];
    while (moves.length < 60 && !chess.isGameOver()) {
      const all = chess.moves({ verbose: true });
      const pawnTakes = all.filter((m) => m.piece === "p" && m.captured);
      const knights = all.filter((m) => m.piece === "n");
      const pawns = all.filter((m) => m.piece === "p");
      const roll = random();
      const move = pick(
        pawnTakes.length && roll < 0.8
          ? pawnTakes
          : knights.length && roll < 0.85
            ? knights
            : pawns.length && roll < 0.95
              ? pawns
              : all,
      );
      chess.move(move);
      moves.push(move.lan);
      if (moves.length < 7) continue;
      const fen = fenAfter(chess);
      if (retroStuck(fen)) consider(fen, move, moves);
    }
  }
}

if (source === "home") home();
else if (source === "steered") steered();
else if (source === "tight") tight();
else replayGames();
stats.minutes = Number(elapsed().toFixed(1));
writeFileSync(`${out}.stats.json`, JSON.stringify(stats, null, 1));
console.log(JSON.stringify(stats));
