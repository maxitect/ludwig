/**
 * T336 spike: looks for some legal game, of any length, that ends at a given position, by taking moves back until
 * the starting position is reached. Failure within the budget says nothing about whether such a game exists.
 */

import { assign, brokenRule } from "./deep-retro";
import {
  BISHOP,
  BLACK,
  KING,
  KNIGHT,
  PAWN,
  QUEEN,
  ROOK,
  type RetroMove,
  type RetroState,
  fromFen,
  retroSteps,
  stateKey,
  toFen,
} from "./retro-board";

const START = fromFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - -");
const startCells = String.fromCharCode(...START.cells);

export const isStart = ({ cells, turn, doubled }: RetroState) =>
  turn === 0 && doubled < 0 && String.fromCharCode(...cells) === startCells;

const NEVER = 1000;

const RAY_STEPS: Record<number, readonly (readonly [number, number])[]> = {
  [KNIGHT]: [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]],
  [BISHOP]: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  [ROOK]: [[1, 0], [-1, 0], [0, 1], [0, -1]],
  [QUEEN]: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]],
  [KING]: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]],
};

const SLIDES = [false, false, false, true, true, true, false];
/**
 * What the guess charges for a unit not yet put back, for each piece standing in a piece's way and for each pawn
 * there, which must be taken back first.
 */
export type Weights = {
  missing: number;
  inTheWay: number;
  wall: number;
  /** For each pair of pawns that have passed each other on one file. */
  crossed: number;
  /** For each knight's move to a bishop that can only have been taken where it started; 0 to ignore. */
  shut: number;
};
const WEIGHTS: Weights = { missing: 7, inTheWay: 2, wall: 7, crossed: 4, shut: 1 };
const RAYS = Array.from({ length: 7 }, (_, type) =>
  Array.from({ length: 64 }, (_, square) =>
    (RAY_STEPS[type] ?? []).map(([df, dr]) => {
      const ray: number[] = [];
      for (let n = 1; n < (SLIDES[type] ? 8 : 2); n += 1) {
        const file = (square & 7) + df * n;
        const rank = (square >> 3) + dr * n;
        if (file < 0 || file > 7 || rank < 0 || rank > 7) break;
        ray.push(rank * 8 + file);
      }
      return ray;
    }),
  ),
);

const LIMIT = 64;
const bucket = new Uint8Array(LIMIT * 64);
const filled = new Uint8Array(LIMIT);

/**
 * Take-backs a piece of `type` needs between `home` and each square, at a guess: each piece in the way costs
 * `IN_THE_WAY`, each pawn, far more.
 */
function walks(cells: Uint8Array, type: number, home: number, { inTheWay, wall }: Weights) {
  const found = new Uint8Array(64).fill(LIMIT);
  filled.fill(0);
  found[home] = 0;
  bucket[0] = home;
  filled[0] = 1;
  let pending = 1;
  for (let cost = 0; cost < LIMIT && pending; cost += 1) {
    for (let head = 0; head < filled[cost]; head += 1) {
      const here = bucket[cost * 64 + head];
      pending -= 1;
      if (found[here] < cost) continue;
      const rays = RAYS[type][here];
      for (let r = 0; r < rays.length; r += 1) {
        const ray = rays[r];
        let passed = 0;
        for (let i = 0; i < ray.length; i += 1) {
          const next = ray[i];
          const piece = cells[next];
          const total = cost + 1 + passed;
          if (piece) passed += (piece & 7) === PAWN ? wall : inTheWay;
          if (total >= found[next] || total >= LIMIT || filled[total] === 64) continue;
          found[next] = total;
          bucket[total * 64 + filled[total]] = next;
          filled[total] += 1;
          pending += 1;
        }
      }
    }
  }
  return found;
}

/** Walk tables read from one board, shared by the positions one step from it, which differ only a little. */
function tablesFor(cells: Uint8Array, weights: Weights = WEIGHTS) {
  const tables: Uint8Array[] = [];
  return {
    ...weights,
    walk: (type: number, home: number, square: number) =>
      (tables[type * 64 + home] ??= walks(cells, type, home, weights))[square],
  };
}

/** Home files of each officer type. */
const HOME_FILES: number[][] = [[], [], [1, 6], [2, 5], [0, 7], [3], [4]];
const pawnMemo = new Map<string, number>();

function pawnCost(side: number, square: number, file: number) {
  const steps = (side ? 7 - (square >> 3) : square >> 3) - 1;
  const across = Math.abs((square & 7) - file);
  return steps < 0 || across > steps ? NEVER : steps + across;
}

/** A promoted piece goes back to the last rank and then its pawn walks home. */
function promotedCost(side: number, square: number, file: number) {
  const last = side ? 0 : 7;
  return (square >> 3 === last ? 0 : 1) + 14 + Math.abs((square & 7) - file);
}

function sideDistance(
  cells: Uint8Array,
  side: number,
  { walk, missing, crossed, shut }: ReturnType<typeof tablesFor>,
) {
  let total = 0;
  let count = 0;
  let key = `${side}`;
  const pawns: number[] = [];
  const promoted: number[] = [];
  const officers: number[][] = [[], [], [], [], [], [], []];
  for (let square = 0; square < 64; square += 1) {
    const piece = cells[square];
    if (!piece || piece >> 3 !== side) continue;
    count += 1;
    const type = piece & 7;
    if (type === PAWN) {
      pawns.push(square);
      const rank = side ? 7 - (square >> 3) : square >> 3;
      // A pawn with something behind it cannot be taken back until that moves.
      if (rank > 1 && cells[square + (side ? 8 : -8)]) total += 2;
    } else officers[type].push(square);
  }

  for (let type = KNIGHT; type <= KING; type += 1) {
    const here = officers[type];
    if (!here.length) continue;
    const homes = HOME_FILES[type].map((file) => side * 56 + file);
    const costs = here.map((square) => homes.map((home) => walk(type, home, square)));
    // Which pieces are the originals: the cheapest way to fill the homes, the rest being promoted.
    let best = NEVER;
    let chosen = [-1, -1];
    for (let i = -1; i < here.length; i += 1) {
      for (let j = -1; j < (homes.length > 1 ? here.length : 0); j += 1) {
        if (i >= 0 && i === j) continue;
        const a = i < 0 ? NEVER : costs[i][0];
        const b = homes.length > 1 ? (j < 0 ? NEVER : costs[j][1]) : 0;
        const used = (a < NEVER ? 1 : 0) + (homes.length > 1 && b < NEVER ? 1 : 0);
        const unfilled = Math.min(here.length, homes.length) - used;
        const value = (a < NEVER ? a : 0) + (b < NEVER ? b : 0) + unfilled * 40;
        if (value < best) {
          best = value;
          chosen = [a < NEVER ? i : -1, b < NEVER ? j : -1];
        }
      }
    }
    for (let i = 0; i < here.length; i += 1) {
      if (i === chosen[0]) total += costs[i][0];
      else if (homes.length > 1 && i === chosen[1]) total += costs[i][1];
      else if (type === KING) return NEVER;
      else promoted.push(here[i]);
    }
  }

  // Pawns of one file that have passed each other: one of the two has to have left it and come back.
  if (!side) {
    for (const square of pawns) {
      for (let below = square - 8; below >= 8; below -= 8) {
        if (cells[below] === BLACK + PAWN) total += crossed;
      }
    }
  }

  key += String.fromCharCode(...pawns, 64, ...promoted);
  let value = pawnMemo.get(key);
  if (value === undefined) {
    const files = [0, 1, 2, 3, 4, 5, 6, 7];
    value = assign([
      ...pawns.map((square) => files.map((file) => pawnCost(side, square, file))),
      ...promoted.map((square) => files.map((file) => promotedCost(side, square, file))),
    ]).total;
    if (pawnMemo.size > 200_000) pawnMemo.clear();
    pawnMemo.set(key, value);
  }
  return total + value + missing * (16 - count) + (missing ? shut * takenAtHome(cells, side) : 0);
}

/**
 * A bishop between two pawns that have not moved never left its square, so if it is not there it was taken there,
 * and only a knight can get in to be taken back out.
 */
function takenAtHome(cells: Uint8Array, side: number) {
  let total = 0;
  const rank = side * 56;
  const pawns = rank + (side ? -8 : 8);
  for (const file of [2, 5]) {
    const home = rank + file;
    const shut = cells[pawns + file - 1] === side * BLACK + PAWN && cells[pawns + file + 1] === side * BLACK + PAWN;
    if (!shut || cells[home] === side * BLACK + BISHOP) continue;
    let nearest = NO_KNIGHT;
    for (let square = 0; square < 64; square += 1) {
      if (cells[square] !== (side ^ 1) * BLACK + KNIGHT) continue;
      nearest = Math.min(nearest, knightMoves(square, home));
    }
    total += nearest;
  }
  return total;
}

/** What it is expected to cost to bring a knight to a square when none is on the board. */
const NO_KNIGHT = 8;

const knightMoves = (from: number, to: number) => {
  const x = Math.abs((from & 7) - (to & 7));
  const y = Math.abs((from >> 3) - (to >> 3));
  return Math.max(Math.ceil(Math.max(x, y) / 2), Math.ceil((x + y) / 3));
};

/** How far a position looks from the start. 1000 and over: its pawns and pieces can never all get home. */
export const distance = (cells: Uint8Array, tables = tablesFor(cells)) =>
  sideDistance(cells, 0, tables) + sideDistance(cells, 1, tables);

type Node = { state: RetroState; move?: RetroMove; parent?: Node; length: number; score: number };

/** A 52-bit hash. A collision only loses a line, which a search that may fail can afford. */
function hashOf(key: string) {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = 0; i < key.length; i += 1) {
    const code = key.charCodeAt(i) + i;
    a = Math.imul(a ^ code, 0x01000193);
    b = Math.imul(b ^ code, 0x5bd1e995);
  }
  return (a >>> 0) * 0x100000 + (b >>> 12);
}

/** Lines beyond this are dropped, the least promising half at a time. */
const OPEN_LINES = 400_000;

class Heap {
  private items: Node[] = [];
  /** A sorted array is already a heap. */
  trim() {
    this.items.sort((a, b) => a.score - b.score);
    this.items.length = OPEN_LINES / 2;
  }
  get size() {
    return this.items.length;
  }
  push(node: Node) {
    const items = this.items;
    items.push(node);
    let i = items.length - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (items[up].score <= node.score) break;
      items[i] = items[up];
      i = up;
    }
    items[i] = node;
  }
  pop() {
    const items = this.items;
    const top = items[0];
    const last = items.pop()!;
    if (items.length) {
      let i = 0;
      for (;;) {
        let child = 2 * i + 1;
        if (child >= items.length) break;
        if (child + 1 < items.length && items[child + 1].score < items[child].score) child += 1;
        if (items[child].score >= last.score) break;
        items[i] = items[child];
        i = child;
      }
      items[i] = last;
    }
    return top;
  }
}

/** Small seeded generator, so that a run can be repeated. */
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type FindOptions = {
  /** Positions that may be expanded. */
  positions: number;
  /** Milliseconds. */
  ms?: number;
  seed?: number;
  /** How much a long game counts against a line: 0 is pure greed. */
  lengthWeight?: number;
  noise?: number;
  /** How much a line is put off for each doubling of positions already tried with its pawns and unit count. */
  spread?: number;
  /** What the guess charges, where it differs from the usual. The first phase charges nothing for units taken. */
  weights?: Partial<Weights>;
  /** How near home, by those weights, the units must be before the second phase is tried. */
  handover?: number;
  /** Positions the second phase may expand each time it is tried. */
  second?: number;
  /** Use the deep rules to drop lines no game can have produced. */
  rules?: boolean;
  /** The first move taken back must satisfy this: the game's last move. */
  last?: (move: RetroMove) => boolean;
};

export type Found =
  | { found: true; moves: string[]; expanded: number; ms: number }
  | {
      found: false;
      /** `dead` means every line tried ran out, which within these prunings is still not a proof. */
      reason: "positions" | "time" | "dead";
      expanded: number;
      ms: number;
      /** The closest the search came to the start. */
      closest: { distance: number; fen: string };
    };

const square = (s: number) => `${"abcdefgh"[s & 7]}${(s >> 3) + 1}`;

/** The forward move, as UCI, that a retro move takes back. */
export const uciOf = ({ state, move }: { state: RetroState; move: RetroMove }) =>
  `${square(move.from)}${square(move.to)}${
    move.unpromote ? " pnbrqk"[state.cells[move.to] & 7] : ""
  }`;

/** Pawns, kings and how many units each side has. */
function shapeOf(cells: Uint8Array) {
  let key = "";
  let white = 0;
  let black = 0;
  for (let square = 0; square < 64; square += 1) {
    const piece = cells[square];
    if (!piece) continue;
    if (piece >> 3) black += 1;
    else white += 1;
    if ((piece & 7) === PAWN || (piece & 7) === KING) key += String.fromCharCode(square, piece);
  }
  return key + String.fromCharCode(white, black);
}

/**
 * Two searches, the second run from inside the first. The first brings the units on the board home, unlocking what holds them, and
 * cares nothing for those taken. The second starts from the board it left, which is open, and restores the rest.
 */
export function findGame(fen: string, options: FindOptions): Found {
  const {
    positions,
    ms = Infinity,
    seed = 1,
    lengthWeight = 0.02,
    noise = 2,
    spread = 1,
    weights: own,
    handover = 6,
    second = 20_000,
    rules = true,
    last,
  } = options;
  const full = { ...WEIGHTS, ...own };
  const weights = { ...full, missing: own?.missing ?? 0 };
  const started = performance.now();
  const next = random(seed);
  const root = fromFen(fen);
  const elapsed = () => Math.round(performance.now() - started);
  let expanded = 0;
  let closest = { distance: Infinity, state: root };

  /** Expands lines from `origin` until `finish` makes a whole line of one, or `limit` positions have been tried. */
  function search(
    origin: Node,
    phaseWeights: Weights,
    limit: number,
    finish: (child: Node, far: number) => Node | null,
  ): Node | "positions" | "time" | "dead" {
    const heap = new Heap();
    const seen = new Set<number>([hashOf(stateKey(origin.state))]);
    const tried = new Map<string, number>();
    heap.push({ ...origin, score: 0 });
    const stop = Math.min(positions, expanded + limit);
    while (heap.size) {
      if (expanded >= stop) return "positions";
      if (!(expanded & 63) && performance.now() - started > ms) return "time";
      if (heap.size > OPEN_LINES) heap.trim();
      const node = heap.pop();
      // The rules cost far more than a step, and their verdict seldom changes unless a pawn or a capture does.
      const changed =
        node.move &&
        (node.move.uncapture || node.move.unpromote || (node.parent!.state.cells[node.move.to] & 7) === PAWN);
      if (rules && changed && brokenRule(toFen(node.state))) continue;
      expanded += 1;
      const shape = shapeOf(node.state.cells);
      tried.set(shape, (tried.get(shape) ?? 0) + 1);
      const tables = tablesFor(node.state.cells, phaseWeights);
      for (const { move, prior } of retroSteps(node.state)) {
        if (!node.parent && last && !last(move)) continue;
        const key = hashOf(stateKey(prior));
        if (seen.has(key)) continue;
        seen.add(key);
        const far = distance(prior.cells, tables);
        if (far >= NEVER) continue;
        const child = {
          state: prior,
          move,
          parent: node,
          length: node.length + 1,
          score:
            far +
            lengthWeight * (node.length + 1) +
            spread * Math.log2(1 + (tried.get(shapeOf(prior.cells)) ?? 0)) +
            noise * next(),
        };
        const end = finish(child, far);
        if (end) return end;
        if (far < closest.distance) closest = { distance: far, state: prior };
        heap.push(child);
      }
    }
    return "dead";
  }

  const fail = (reason: "positions" | "time" | "dead"): Found => ({
    found: false,
    reason,
    expanded,
    ms: elapsed(),
    closest: { distance: closest.distance, fen: toFen(closest.state) },
  });

  const whole = (child: Node) => (isStart(child.state) ? child : null);
  let restoring = false;
  const tried = new Set<string>();
  const end = search({ state: root, length: 0, score: 0 }, weights, positions, (child, far) => {
    if (isStart(child.state)) return child;
    // One second phase for each pawn skeleton and unit count: its neighbours would fail alike.
    if (restoring || far > handover || tried.has(shapeOf(child.state.cells))) return null;
    tried.add(shapeOf(child.state.cells));
    restoring = true;
    const found = search(child, { ...full, missing: WEIGHTS.missing }, second, whole);
    restoring = false;
    return typeof found === "string" ? null : found;
  });
  if (typeof end === "string") return fail(end);

  const game: string[] = [];
  for (let at = end; at.parent; at = at.parent) {
    game.push(uciOf({ state: at.parent.state, move: at.move! }));
  }
  return { found: true, moves: game, expanded, ms: elapsed() };
}
