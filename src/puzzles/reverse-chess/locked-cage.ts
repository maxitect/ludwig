/**
 * T336 spike: the "cage that can never be opened" rule. Used by nothing the app serves or the verifier runs.
 *
 * Take some of the units on the board and forget the rest. On that thinned board let the sides take back moves in
 * turn, let a side that has a forgotten unit pass instead, and allow any take-back the real board could have
 * allowed. If no sequence at all brings every
 * unit that is kept back to a square it could have started on, no legal game reaches the position.
 *
 * Why this is sound: take the real take-backs from a reachable position to the start and drop the forgotten units
 * from each. What is left is a sequence this rule allows, because
 * - a move of a forgotten unit changes nothing, and a unit uncaptured on the way may be forgotten too;
 * - leaving units out only ever empties squares, so no path or square is wrongly blocked;
 * - a move of a forgotten unit is a pass, and the position it gave was legal;
 * - a sliding piece gives check only from next door, since a forgotten unit may have stood in
 *   the way of anything longer;
 * - a king may castle back without its rook if the rook was forgotten;
 * - at the start every kept unit stands where one of its kind began.
 * So a position is rejected only when the whole of this smaller space has been searched without getting there.
 * A search that runs out of its budget, on every choice of units, keeps the position.
 */

import { budget, certify, type Budget, type Certificate as Proof, type Removal } from "./deep-retro";
import {
  BISHOP,
  BLACK,
  KING,
  KNIGHT,
  PAWN,
  QUEEN,
  ROOK,
  attacked,
  fromFen,
  frozenBit,
  retroSteps,
} from "./retro-board";

const HOME_FILES: number[][] = [[], [], [1, 6], [2, 5], [0, 7], [3], [4]];

/** Take-backs between `square` and the nearest square a unit of this kind began on, on an empty board. */
function fromHome(piece: number, square: number) {
  const side = piece >> 3;
  const type = piece & 7;
  const rank = side ? 7 - (square >> 3) : square >> 3;
  if (type === PAWN) return rank - 1;
  let best = 8;
  for (const home of HOME_FILES[type]) {
    const x = Math.abs((square & 7) - home);
    if (!x && !rank) return 0;
    const moves =
      type === KNIGHT
        ? Math.max(Math.ceil(Math.max(x, rank) / 2), Math.ceil((x + rank) / 3))
        : type === KING
          ? Math.max(x, rank)
          : type === ROOK
            ? !x || !rank ? 1 : 2
            : !x || !rank || x === rank ? 1 : 2;
    best = Math.min(best, moves);
  }
  return best;
}

const ORTHOGONAL = [1, -1, 8, -8];

/** A square count's worth of "not home yet", with a nudge for pieces standing next to each other. */
function farness(cells: Uint8Array) {
  let total = 0;
  for (let square = 0; square < 64; square += 1) {
    const piece = cells[square];
    if (!piece) continue;
    const away = fromHome(piece, square);
    total += 4 * away;
    if (away) {
      for (const step of ORTHOGONAL) if (cells[square + step]) total += 1;
    }
  }
  return total;
}

export type Thinned = {
  cells: Uint8Array;
  turn: number;
  frozen: number;
  /** Pawn captures taken back so far, by the side of the victim. */
  taken: [number, number];
};

const key = ({ cells, turn, frozen, taken }: Thinned) =>
  String.fromCharCode(...cells, turn, frozen, taken[0], taken[1]);

export type Closure = "open" | "locked" | "unknown";

/**
 * The states one take-back leads to on a thinned board. `passes` says, by side, whether that side may have moved a
 * forgotten unit instead, which changes only whose turn it is.
 */
export function thinnedSteps(
  node: Thinned,
  room: readonly [number, number],
  passes: readonly boolean[],
) {
  const { cells, turn, frozen } = node;
  const mover = turn ^ 1;
  const state = { cells, turn, frozen, doubled: -1 };
  const priors: Thinned[] = retroSteps(state, { contactChecks: true }).flatMap(({ move, prior }) => {
    const next = prior.cells;
    const pawnTook = (next[move.from] & 7) === PAWN && (move.from & 7) !== (move.to & 7);
    // Whatever was uncaptured is forgotten.
    if (move.uncapture) next[move.to] = 0;
    if (move.enPassant) next[move.to - (mover ? -8 : 8)] = 0;
    const taken: [number, number] = [...node.taken];
    if (pawnTook) {
      // The pawn's victim is one of the other side's missing units.
      if (taken[turn] >= room[turn]) return [];
      taken[turn] += 1;
    }
    return [{ cells: next, turn: mover, frozen: prior.frozen, taken }];
  });

  const king = cells.indexOf(turn * BLACK + KING);
  // Neither a castling nor a pass can have been played with the other side's king already in check.
  const quietHolds = king < 0 || !attacked(cells, king, mover, true);
  const home = mover ? 60 : 4;
  for (const [to, rookNow, rookHome] of [
    [home + 2, home + 1, home + 3],
    [home - 2, home - 1, home - 4],
  ]) {
    if (
      quietHolds &&
      cells[to] === mover * BLACK + KING &&
      !cells[home] &&
      !cells[rookNow] &&
      !cells[rookHome] &&
      !attacked(cells, home, turn, true) &&
      !attacked(cells, rookNow, turn, true)
    ) {
      const next = cells.slice();
      next[home] = next[to];
      next[to] = 0;
      priors.push({ cells: next, turn: mover, frozen: frozen | frozenBit(home), taken: node.taken });
    }
  }

  if (passes[mover] && quietHolds) priors.push({ ...node, turn: mover });
  return priors;
}

/**
 * Searches the space of one choice of kept units, nearest to home first.
 * `room` is how many units of each side are off the board, which bounds the captures its pawns can take back.
 */
export function close(
  root: Thinned,
  room: readonly [number, number],
  passes: readonly boolean[],
  budget: number,
): { result: Closure; states: number } {
  const seen = new Set<string>([key(root)]);
  const buckets: Thinned[][] = [];
  let lowest = Infinity;
  let pending = 0;
  const push = (node: Thinned) => {
    const score = farness(node.cells);
    (buckets[score] ??= []).push(node);
    lowest = Math.min(lowest, score);
    pending += 1;
  };
  push(root);
  while (pending) {
    while (!buckets[lowest]?.length) lowest += 1;
    const node = buckets[lowest].pop()!;
    pending -= 1;
    if (!lowest && !node.turn) return { result: "open", states: seen.size };
    for (const prior of thinnedSteps(node, room, passes)) {
      const id = key(prior);
      if (seen.has(id)) continue;
      seen.add(id);
      if (seen.size > budget) return { result: "unknown", states: seen.size };
      push(prior);
    }
  }
  return { result: "locked", states: seen.size };
}

/** Choices of which units to keep, the telling ones first: everything, one end of the board, officers aside. */
export function choices(cells: Uint8Array) {
  const keep = (test: (square: number, piece: number) => boolean) =>
    cells.map((piece, square) => (piece && test(square, piece) ? piece : 0));
  const rank = (square: number) => square >> 3;
  const kinds = [PAWN, KING];
  const zones = [
    (square: number) => rank(square) <= 2,
    (square: number) => rank(square) >= 5,
    (square: number) => rank(square) <= 3,
    (square: number) => rank(square) >= 4,
    () => true,
  ];
  const all = zones.flatMap((zone) => [
    keep((square) => zone(square)),
    ...[KNIGHT, BISHOP, ROOK, QUEEN].map((spare) =>
      keep((square, piece) => zone(square) && (piece & 7) !== spare),
    ),
    keep((square, piece) => zone(square) && kinds.includes(piece & 7)),
  ]);
  const seen = new Set<string>();
  return all.filter((choice) => {
    const id = String.fromCharCode(...choice);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

const START_COUNT = 16;

/** Whether a side may pass: it has a unit that was left out, or one that could be put back. */
export const passesFor = (
  board: Uint8Array,
  kept: Uint8Array,
  room: readonly [number, number],
) =>
  [0, 1].map(
    (side) =>
      room[side] > 0 ||
      board.some((piece, square) => !!piece && piece >> 3 === side && !kept[square]),
  );

export const roomOn = (cells: Uint8Array) =>
  [0, 1].map(
    (side) => START_COUNT - cells.filter((piece) => piece && piece >> 3 === side).length,
  ) as [number, number];

export type CageVerdict = {
  locked: boolean;
  /** The kept units, as cells, and the states searched, when locked. */
  kept?: Uint8Array;
  states?: number;
};

/** Whether some choice of units can never get home, searching at most `budget` states for each choice. */
export function lockedCage(fen: string, budget = 20_000): CageVerdict {
  const root = fromFen(fen);
  const room = roomOn(root.cells);
  for (const cells of choices(root.cells)) {
    const passes = passesFor(root.cells, cells, room);
    const thinned: Thinned = { cells, turn: root.turn, frozen: root.frozen, taken: [0, 0] };
    const { result, states } = close(thinned, room, passes, budget);
    if (result === "locked") return { locked: true, kept: cells, states };
  }
  return { locked: false };
}

export type CageCertificate = Omit<Proof, "removed"> & {
  removed: (Omit<Removal, "rule"> & { rule: Removal["rule"] | "locked-cage" })[];
};

/** `certify`, then the locked-cage rule on whatever it left standing. The verifier does not use this. */
export function certifyWithCages(
  fen: string,
  maxDepth: number,
  limit: Budget = budget(20_000),
  states = 20_000,
): CageCertificate {
  const certificate = certify(fen, maxDepth, limit);
  const removed: CageCertificate["removed"] = [...certificate.removed];
  const survivors = certificate.survivors.filter((step) => {
    if (certificate.survivors.length < 2 || !lockedCage(step.prior, states).locked) return true;
    removed.push({ ...step, rule: "locked-cage", depth: 0 });
    return false;
  });
  return { ...certificate, removed, survivors };
}
