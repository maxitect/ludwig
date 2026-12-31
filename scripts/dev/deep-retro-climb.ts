import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { budget, brokenRule, certify } from "../../src/puzzles/reverse-chess/deep-retro";
import { retroKey } from "../../src/puzzles/reverse-chess/engine";
import { lockedCage } from "../../src/puzzles/reverse-chess/locked-cage";
import { BISHOP, BLACK, KING, KNIGHT, PAWN, QUEEN, ROOK, fromFen, placementOf } from "../../src/puzzles/reverse-chess/retro-board";

/**
 * T342. A local search for deep positions: boards the look-ahead nearly settles are kept in a pool and changed
 * a square at a time, which finds far more than building each board afresh (T336).
 *   tsx scripts/dev/deep-retro-climb.ts <seed> <active seconds> <out.jsonl> [pause file] [seed boards file]
 * The clock stops while the pause file exists. Every board with one last move and a wrong candidate that needed
 * look-ahead or the cage rule is appended to <out.jsonl> as found.
 * What it leaves out: White to move; more than 16 men a side or 7 officers and pawns of White beyond the wall;
 * boards with more than 22 candidates after the position rules; look-ahead past two moves or 800 positions;
 * positions settled without look-ahead, however long the proof.
 */
const [seed = "1", seconds = "60", out = "climb.jsonl", pause = "", seeds = ""] = process.argv.slice(2);

let state = Number(seed) * 2654435761;
const random = () => {
  state = (Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
  return state / 4294967296;
};
const int = (n: number) => Math.floor(random() * n);
const pick = <T>(items: readonly T[]) => items[int(items.length)];

const OFFICERS = [KNIGHT, BISHOP, BISHOP, ROOK, ROOK, QUEEN];

function fresh() {
  const cells = new Uint8Array(64);
  const put = (square: number, piece: number) => {
    if (!cells[square]) cells[square] = piece;
  };
  const homeArmy = random() < 0.4;
  for (let file = 0; file < 8; file += 1) {
    const roll = random();
    const rank = roll < 0.65 ? 6 : roll < 0.85 ? 5 : roll < 0.9 ? 4 : -1;
    if (rank >= 0) put(rank * 8 + file, BLACK + PAWN);
    if (homeArmy && random() < 0.8) put(8 + file, PAWN);
    if (homeArmy && random() < 0.6 && file !== 4) put(file, [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK][file]);
  }
  put(40 + int(24), BLACK + KING);
  put(32 + int(32), KING);
  for (let n = int(4); n > 0; n -= 1) put(40 + int(24), BLACK + pick(OFFICERS));
  for (let n = 1 + int(4); n > 0; n -= 1) put(32 + int(32), pick([...OFFICERS, PAWN]));
  return cells;
}

function mutate(parent: Uint8Array) {
  const cells = parent.slice();
  for (let n = 1 + (random() < 0.35 ? 1 : 0) + (random() < 0.15 ? 1 : 0); n > 0; n -= 1) {
    const taken = [...cells.keys()].filter((square) => cells[square]);
    const from = pick(taken);
    const piece = cells[from];
    const roll = random();
    const king = (piece & 7) === KING;
    if (roll < 0.55) {
      // A step, mostly next door.
      const to = random() < 0.7 ? from + pick([-9, -8, -7, -1, 1, 7, 8, 9]) : 24 + int(40);
      if (to >= 0 && to < 64 && !cells[to]) {
        cells[to] = piece;
        cells[from] = 0;
      }
    } else if (roll < 0.7) {
      if (!king) cells[from] = 0;
    } else if (roll < 0.9) {
      const to = 32 + int(32);
      const black = random() < 0.35;
      if (!cells[to]) cells[to] = (black ? BLACK : 0) + pick([PAWN, PAWN, ...OFFICERS]);
    } else if (!king) {
      cells[from] = (piece & BLACK) + pick([PAWN, ...OFFICERS]);
    }
  }
  return cells;
}

const onEndRank = (cells: Uint8Array) =>
  cells.some((piece, square) => (piece & 7) === PAWN && (square < 8 || square >= 56));

/** Worth of a board as a parent, 0 for none, and the record of a board to keep. */
function judge(cells: Uint8Array) {
  if (onEndRank(cells)) return { score: 0 };
  const fen = `${placementOf(cells)} b - - 0 1`;
  if (brokenRule(fen)) return { score: 0 };
  const first = certify(fen, 0);
  const left = first.survivors.length;
  if (first.candidates < 4 || !left || left > 22) return { score: 0 };
  const { candidates, survivors, removed, cutShort } = certify(fen, 2, budget(800));
  if (!survivors.length || cutShort) return { score: 0 };
  const late = removed.filter(({ depth }) => depth > 0);
  const deepest = Math.max(0, ...late.map(({ depth }) => depth));
  const score = survivors.length > 6 ? 1 : 2 + late.length + 6 * deepest + (7 - survivors.length);
  if (survivors.length !== 1 || deepest < 1) return { score };
  const [{ retro, prior }] = survivors;
  if (lockedCage(fen, 3_000).locked || lockedCage(prior, 3_000).locked) return { score: 0 };
  return { score, keep: { fen, last: retroKey(retro), candidates, deepest, late: late.map((r) => `${retroKey(r.retro)}@${r.depth}`) } };
}

const sleeper = new Int32Array(new SharedArrayBuffer(4));
const pool: { cells: Uint8Array; score: number; tries: number }[] = [];
const seen = new Set<string>();
/** Kept boards by the last move and the moves that needed looking back, so one find cannot fill the file. */
const shapes = new Map<string, number>();
const starts = seeds && existsSync(seeds)
  ? readFileSync(seeds, "utf8").trim().split("\n").map((line) => fromFen(line).cells)
  : [];

let active = 0;
let built = 0;
let kept = 0;
let mark = Date.now();
while (active < Number(seconds) * 1000) {
  while (pause && existsSync(pause)) {
    Atomics.wait(sleeper, 0, 0, 2_000);
    mark = Date.now();
  }
  const parent = pool.length && random() < 0.85 ? pool[Math.min(int(pool.length), int(pool.length))] : null;
  const cells = starts.pop() ?? (parent ? mutate(parent.cells) : fresh());
  if (parent) parent.tries += 1;
  const id = String.fromCharCode(...cells);
  if (!seen.has(id)) {
    seen.add(id);
    built += 1;
    try {
      const { score, keep } = judge(cells);
      if (keep) {
        const shape = `${keep.last}|${keep.late.join()}`;
        shapes.set(shape, (shapes.get(shape) ?? 0) + 1);
        if (shapes.get(shape)! <= 2) {
          kept += 1;
          appendFileSync(out, `${JSON.stringify(keep)}\n`);
        }
      }
      // A kept board is not a parent: its neighbours are the same idea.
      if (score > 3 && !keep) pool.push({ cells, score, tries: 0 });
    } catch {
      // Not a board chess.js accepts.
    }
  }
  if (built % 200 === 0) {
    pool.sort((a, b) => b.score - b.tries / 40 - (a.score - a.tries / 40));
    pool.length = Math.min(pool.length, 300);
  }
  const now = Date.now();
  active += now - mark;
  mark = now;
}
console.log(JSON.stringify({ seed, built, kept, shapes: shapes.size, best: pool[0]?.score }));
