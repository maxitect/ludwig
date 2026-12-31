/**
 * T336 spike: a compact board and a fast generator of single retro moves, for searches that visit millions of
 * positions. `enumerateRetroSteps` answers the same question through chess.js and is too slow for that.
 * Used by nothing the app serves.
 */

export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;
/** Added to a piece type for Black. */
export const BLACK = 8;

export type RetroState = {
  /** 0 is a1, 63 is h8; 0 for empty, else the type, plus `BLACK`. */
  cells: Uint8Array;
  /** Side to move in this position: 0 White, 1 Black. */
  turn: number;
  /** Home squares whose king or rook has never moved (bits: a1, e1, h1, a8, e8, h8). */
  frozen: number;
  /** Square of a pawn whose double step must have been the last move, because it was then taken en passant; -1. */
  doubled: number;
};

export type RetroMove = {
  from: number;
  to: number;
  /** Type of the piece put back, 0 for none. */
  uncapture: number;
  unpromote: boolean;
  enPassant: boolean;
  castle: boolean;
};

const FROZEN_SQUARES = [0, 4, 7, 56, 60, 63];
export const frozenBit = (square: number) => {
  const index = FROZEN_SQUARES.indexOf(square);
  return index < 0 ? 0 : 1 << index;
};

const LETTERS = " pnbrqk";

export const colourOf = (piece: number) => piece >> 3;
export const typeOf = (piece: number) => piece & 7;

export function fromFen(fen: string): RetroState {
  const [placement, turn, castling = "-", enPassant = "-"] = fen.split(" ");
  const cells = new Uint8Array(64);
  let rank = 7;
  let file = 0;
  for (const char of placement) {
    if (char === "/") {
      rank -= 1;
      file = 0;
    } else if (char >= "1" && char <= "8") {
      file += Number(char);
    } else {
      const type = LETTERS.indexOf(char.toLowerCase());
      cells[rank * 8 + file] = char === char.toLowerCase() ? type + BLACK : type;
      file += 1;
    }
  }
  let frozen = 0;
  for (const right of castling === "-" ? "" : castling) {
    const base = right === right.toUpperCase() ? 0 : 56;
    frozen |=
      frozenBit(base + 4) | frozenBit(base + (right.toLowerCase() === "k" ? 7 : 0));
  }
  const doubled =
    enPassant === "-"
      ? -1
      : enPassant.charCodeAt(0) - 97 + (enPassant[1] === "3" ? 24 : 32);
  return { cells, turn: turn === "w" ? 0 : 1, frozen, doubled };
}

export function placementOf(cells: Uint8Array) {
  const ranks: string[] = [];
  for (let rank = 7; rank >= 0; rank -= 1) {
    let text = "";
    let empty = 0;
    for (let file = 0; file < 8; file += 1) {
      const piece = cells[rank * 8 + file];
      if (!piece) {
        empty += 1;
        continue;
      }
      if (empty) text += empty;
      empty = 0;
      const letter = LETTERS[typeOf(piece)];
      text += colourOf(piece) ? letter : letter.toUpperCase();
    }
    ranks.push(empty ? text + empty : text);
  }
  return ranks.join("/");
}

/** A FEN with only the castling rights that `frozen` still vouches for. */
export function toFen({ cells, turn, frozen }: RetroState) {
  const rights = [
    ["K", 4, 7],
    ["Q", 4, 0],
    ["k", 60, 63],
    ["q", 60, 56],
  ] as const;
  const castling = rights
    .filter(([, king, rook]) => frozen & frozenBit(king) && frozen & frozenBit(rook))
    .map(([letter]) => letter)
    .join("");
  return `${placementOf(cells)} ${turn ? "b" : "w"} ${castling || "-"} - 0 1`;
}

export const stateKey = ({ cells, turn, frozen, doubled }: RetroState) =>
  String.fromCharCode(...cells, turn, frozen, doubled + 1);

type Ray = number[];
const rays = (steps: readonly (readonly [number, number])[], slide: boolean) =>
  Array.from({ length: 64 }, (_, square) =>
    steps.flatMap(([df, dr]) => {
      const ray: Ray = [];
      for (let n = 1; n < (slide ? 8 : 2); n += 1) {
        const file = (square & 7) + df * n;
        const rank = (square >> 3) + dr * n;
        if (file < 0 || file > 7 || rank < 0 || rank > 7) break;
        ray.push(rank * 8 + file);
      }
      return ray.length ? [ray] : [];
    }),
  );

const ORTHOGONAL = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const KNIGHT_STEPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]] as const;

const KNIGHT_RAYS = rays(KNIGHT_STEPS, false);
const KING_RAYS = rays([...ORTHOGONAL, ...DIAGONAL], false);
const ROOK_RAYS = rays(ORTHOGONAL, true);
const BISHOP_RAYS = rays(DIAGONAL, true);
const PIECE_RAYS = [
  [],
  [],
  KNIGHT_RAYS,
  BISHOP_RAYS,
  ROOK_RAYS,
  rays([...ORTHOGONAL, ...DIAGONAL], true),
  KING_RAYS,
];

/** Whether a piece of side `by` attacks `square`. With `contactOnly`, sliders count only from next door. */
export function attacked(
  cells: Uint8Array,
  square: number,
  by: number,
  contactOnly = false,
) {
  const base = by * BLACK;
  const rank = square >> 3;
  const file = square & 7;
  const behind = rank + (by ? 1 : -1);
  if (behind >= 0 && behind < 8) {
    if (file > 0 && cells[behind * 8 + file - 1] === base + PAWN) return true;
    if (file < 7 && cells[behind * 8 + file + 1] === base + PAWN) return true;
  }
  for (const [next] of KNIGHT_RAYS[square]) {
    if (cells[next] === base + KNIGHT) return true;
  }
  for (const [next] of KING_RAYS[square]) {
    if (cells[next] === base + KING) return true;
  }
  for (const [list, type] of [
    [ROOK_RAYS, ROOK],
    [BISHOP_RAYS, BISHOP],
  ] as const) {
    for (const ray of list[square]) {
      for (const next of ray) {
        const piece = cells[next];
        if (piece) {
          if (piece === base + type || piece === base + QUEEN) return true;
          break;
        }
        if (contactOnly) break;
      }
    }
  }
  return false;
}

/** The most `side` can ever have held: eight pawns, promotions included, bishop colours counted. */
export function materialHolds(cells: Uint8Array, side: number) {
  const count = [0, 0, 0, 0, 0, 0, 0];
  const bishops = [0, 0];
  for (let square = 0; square < 64; square += 1) {
    const piece = cells[square];
    if (!piece || colourOf(piece) !== side) continue;
    const type = typeOf(piece);
    count[type] += 1;
    if (type === BISHOP) bishops[((square >> 3) + square) & 1] += 1;
  }
  const extra =
    Math.max(0, count[QUEEN] - 1) +
    Math.max(0, count[ROOK] - 2) +
    Math.max(0, count[KNIGHT] - 2) +
    Math.max(0, bishops[0] - 1) +
    Math.max(0, bishops[1] - 1);
  const total = count.reduce((sum, n) => sum + n, 0);
  return count[PAWN] + extra <= 8 && total <= 16;
}

type Options = {
  /** Sliding checks are ignored unless adjacent: for a board that leaves pieces out, which might have blocked. */
  contactChecks?: boolean;
};

/**
 * Every retro move from `state` with the position it gives. The side that did not just move must not be in check
 * there; the mover was not in check after its move, which holds by induction from a legal first position.
 */
export function retroSteps(
  state: RetroState,
  { contactChecks = false }: Options = {},
) {
  const { cells, turn, frozen, doubled } = state;
  const mover = turn ^ 1;
  const forward = mover ? -8 : 8;
  const steps: { move: RetroMove; prior: RetroState }[] = [];
  const waitingKing = cells.indexOf(turn * BLACK + KING);

  const add = (
    from: number,
    to: number,
    uncapture: number,
    { unpromote = false, enPassant = false, castle = false } = {},
  ) => {
    const next = cells.slice();
    const piece = unpromote ? mover * BLACK + PAWN : cells[to];
    next[to] = uncapture ? turn * BLACK + uncapture : 0;
    next[from] = piece;
    let priorDoubled = -1;
    let priorFrozen = frozen;
    if (enPassant) {
      priorDoubled = to - forward;
      next[priorDoubled] = turn * BLACK + PAWN;
    }
    if (castle) {
      const kingside = to % 8 === 6;
      const rookNow = kingside ? from + 1 : from - 1;
      const rookHome = kingside ? from + 3 : from - 4;
      next[rookHome] = next[rookNow];
      next[rookNow] = 0;
      priorFrozen |= frozenBit(from) | frozenBit(rookHome);
    }
    if (waitingKing >= 0) {
      const king = uncapture === KING ? -1 : waitingKing;
      if (king >= 0 && attacked(next, king, mover, contactChecks)) return;
    }
    if (uncapture && !materialHolds(next, turn)) return;
    if (unpromote && !materialHolds(next, mover)) return;
    steps.push({
      move: { from, to, uncapture, unpromote, enPassant, castle },
      prior: { cells: next, turn: mover, frozen: priorFrozen, doubled: priorDoubled },
    });
  };

  /** Each way to have arrived on `to`: quietly, or also with any piece taken. */
  const taking = (
    from: number,
    to: number,
    quiet: boolean,
    taking: boolean,
    unpromote = false,
  ) => {
    if (quiet) add(from, to, 0, { unpromote });
    if (!taking) return;
    const onEdge = to < 8 || to >= 56;
    for (let type = onEdge ? KNIGHT : PAWN; type <= QUEEN; type += 1) {
      add(from, to, type, { unpromote });
    }
  };

  const pawn = (to: number, unpromote: boolean) => {
    const back = to - forward;
    if (back < 8 || back >= 56) return;
    const file = to & 7;
    const rank = mover ? 7 - (to >> 3) : to >> 3;
    if (!cells[back]) {
      taking(back, to, true, false, unpromote);
      if (!unpromote && rank === 3 && !cells[back - forward]) {
        add(back - forward, to, 0);
      }
    }
    for (const df of [-1, 1]) {
      if (file + df < 0 || file + df > 7) continue;
      const from = back + df;
      if (cells[from]) continue;
      taking(from, to, false, true, unpromote);
      if (!unpromote && rank === 5 && !cells[back] && !cells[to + forward]) {
        add(from, to, 0, { enPassant: true });
      }
    }
  };

  for (let to = 0; to < 64; to += 1) {
    const piece = cells[to];
    if (!piece || colourOf(piece) !== mover || frozen & frozenBit(to)) continue;
    const type = typeOf(piece);
    if (doubled >= 0) {
      if (to !== doubled) continue;
      const from = to - 2 * forward;
      if (!cells[from] && !cells[to - forward]) add(from, to, 0);
      continue;
    }
    if (type === PAWN) {
      pawn(to, false);
      continue;
    }
    for (const ray of PIECE_RAYS[type][to]) {
      for (const from of ray) {
        if (cells[from]) break;
        taking(from, to, true, true);
      }
    }
    const rank = mover ? 7 - (to >> 3) : to >> 3;
    if (type !== KING && rank === 7) pawn(to, true);
    const home = mover ? 60 : 4;
    if (type === KING && (to === home + 2 || to === home - 2)) {
      const kingside = to === home + 2;
      const rookNow = kingside ? home + 1 : home - 1;
      const rookHome = kingside ? home + 3 : home - 4;
      if (
        cells[rookNow] === mover * BLACK + ROOK &&
        !cells[home] &&
        !cells[rookHome] &&
        (kingside || !cells[home - 3]) &&
        !attacked(cells, home, turn, contactChecks) &&
        !attacked(cells, rookNow, turn, contactChecks)
      ) {
        add(home, to, 0, { castle: true });
      }
    }
  }
  return steps;
}
