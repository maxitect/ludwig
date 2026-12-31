/**
 * T328 spike: elimination rules deeper than `materialPlausible`. Nothing here changes what `puzzles:verify` accepts.
 *
 * Every rule answers "could some legal game from the start position have reached this position?" and may say no
 * only when none can. A rule that cannot decide says yes.
 */

import { enumerateRetroSteps, type Retro } from "./engine";

const WHITE = 0;
const BLACK = 1;
type Side = typeof WHITE | typeof BLACK;
type Kind = "p" | "n" | "b" | "r" | "q" | "k";
type Unit = { side: Side; kind: Kind; square: number };
type Board = { units: Unit[]; turn: Side; castling: string };

/** Squares are 0 (a1) to 63 (h8). */
const fileOf = (square: number) => square & 7;
const rankOf = (square: number) => square >> 3;
const at = (file: number, rank: number) => rank * 8 + file;
const onBoard = (file: number, rank: number) =>
  file >= 0 && file < 8 && rank >= 0 && rank < 8;

export function parseBoard(fen: string): Board {
  const [placement, turn, castling] = fen.split(" ");
  const units: Unit[] = [];
  let rank = 7;
  let file = 0;
  for (const char of placement) {
    if (char === "/") {
      rank -= 1;
      file = 0;
    } else if (char >= "1" && char <= "8") {
      file += Number(char);
    } else {
      const lower = char.toLowerCase() as Kind;
      units.push({
        side: char === lower ? BLACK : WHITE,
        kind: lower,
        square: at(file, rank),
      });
      file += 1;
    }
  }
  return { units, turn: turn === "w" ? WHITE : BLACK, castling };
}

const ORTHOGONAL = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const DIAGONAL = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;
const ALL_EIGHT = [...ORTHOGONAL, ...DIAGONAL];
const KNIGHT = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
] as const;
const STEPS: Record<
  Exclude<Kind, "p">,
  readonly (readonly [number, number])[]
> = {
  n: KNIGHT,
  b: DIAGONAL,
  r: ORTHOGONAL,
  q: ALL_EIGHT,
  k: ALL_EIGHT,
};

/** Home file of each of a side's seven officers other than the king. */
const HOMES: readonly { file: number; kind: Exclude<Kind, "p" | "k"> }[] = [
  { file: 0, kind: "r" },
  { file: 1, kind: "n" },
  { file: 2, kind: "b" },
  { file: 3, kind: "q" },
  { file: 5, kind: "b" },
  { file: 6, kind: "n" },
  { file: 7, kind: "r" },
];
const KING_FILE = 4;
const homeRank = (side: Side) => (side === WHITE ? 0 : 7);
const pawnRank = (side: Side) => (side === WHITE ? 1 : 6);

/** Squares a piece standing on `from` can ever visit when `blocked` squares are never vacated. Over-approximates. */
function region(kind: Exclude<Kind, "p">, from: number, blocked: Uint8Array) {
  const seen = new Uint8Array(64);
  seen[from] = 1;
  const queue = [from];
  for (let head = 0; head < queue.length; head += 1) {
    const square = queue[head];
    for (const [df, dr] of STEPS[kind]) {
      const file = fileOf(square) + df;
      const rank = rankOf(square) + dr;
      if (!onBoard(file, rank)) continue;
      const next = at(file, rank);
      if (seen[next] || blocked[next]) continue;
      seen[next] = 1;
      queue.push(next);
    }
  }
  return { seen, size: queue.length };
}

/** A right in the FEN says that king and rook are on their squares and have never left them. */
function castlingConsistent(board: Board) {
  if (board.castling === "-") return true;
  const has = (side: Side, kind: Kind, file: number) =>
    board.units.some(
      (unit) =>
        unit.side === side &&
        unit.kind === kind &&
        unit.square === at(file, homeRank(side)),
    );
  return [...board.castling].every((right) => {
    const side = right === right.toUpperCase() ? WHITE : BLACK;
    const rookFile = right.toLowerCase() === "k" ? 7 : 0;
    return has(side, "k", KING_FILE) && has(side, "r", rookFile);
  });
}

/** Squares of pawns that stand on their starting rank, which have therefore stood there all game. */
function homePawns(board: Board) {
  const blocked = new Uint8Array(64);
  for (const { side, kind, square } of board.units) {
    if (kind === "p" && rankOf(square) === pawnRank(side)) blocked[square] = 1;
  }
  return blocked;
}

/** Squares never vacated since the start: home pawns, pieces holding a castling right and pieces shut in at home. */
function permanentSquares(board: Board) {
  const blocked = homePawns(board);
  for (const right of board.castling === "-" ? "" : board.castling) {
    const side = right === right.toUpperCase() ? WHITE : BLACK;
    const rank = homeRank(side);
    blocked[at(KING_FILE, rank)] = 1;
    blocked[at(right.toLowerCase() === "k" ? 7 : 0, rank)] = 1;
  }
  let grew = true;
  while (grew) {
    grew = false;
    for (const { side, kind, square } of board.units) {
      if (kind === "p" || blocked[square]) continue;
      const home = rankOf(square) === homeRank(side);
      const file = fileOf(square);
      const isHome =
        home &&
        (kind === "k"
          ? file === KING_FILE
          : HOMES.some((h) => h.kind === kind && h.file === file));
      // Nothing can have come in either: a shut square is shut to every slider, and knights are never shut in.
      if (isHome && region(kind, square, blocked).size === 1) {
        blocked[square] = 1;
        grew = true;
      }
    }
  }
  return blocked;
}

/** A king of `side` can never have stood where a pawn that has not moved all game gives check. */
function kingBarriers(board: Board, side: Side, blocked: Uint8Array) {
  const barred = blocked.slice();
  const forward = side === WHITE ? -1 : 1;
  for (const unit of board.units) {
    const other = enemy(side);
    if (unit.side !== other || unit.kind !== "p") continue;
    if (rankOf(unit.square) !== pawnRank(other)) continue;
    for (const df of [-1, 1]) {
      const file = fileOf(unit.square) + df;
      const rank = rankOf(unit.square) + forward;
      if (onBoard(file, rank)) barred[at(file, rank)] = 1;
    }
  }
  return barred;
}

const FAR = 99;

/** Fewest captures for a `side` pawn that started on `file` to stand on each square. */
function pawnCaptures(side: Side, file: number, blocked: Uint8Array) {
  const cost = new Uint8Array(64).fill(FAR);
  const forward = side === WHITE ? 1 : -1;
  cost[at(file, pawnRank(side))] = 0;
  // Ranks only rise, so one sweep in rank order settles every square.
  for (let step = 0; step < 6; step += 1) {
    const rank = pawnRank(side) + forward * step;
    for (let f = 0; f < 8; f += 1) {
      const here = cost[at(f, rank)];
      if (here === FAR || !onBoard(f, rank + forward)) continue;
      for (const df of [-1, 0, 1]) {
        if (!onBoard(f + df, rank + forward)) continue;
        const next = at(f + df, rank + forward);
        if (blocked[next]) continue;
        const total = here + Math.abs(df);
        if (total < cost[next]) cost[next] = total;
      }
    }
  }
  return cost;
}

/** Start files whose pawn is not provably still at home. */
function freeFiles(board: Board, side: Side) {
  const home = new Set(
    board.units
      .filter(
        (unit) =>
          unit.side === side &&
          unit.kind === "p" &&
          rankOf(unit.square) === pawnRank(side),
      )
      .map((unit) => fileOf(unit.square)),
  );
  return [0, 1, 2, 3, 4, 5, 6, 7].filter((file) => !home.has(file));
}

/** Cheapest way to give every row its own column (Hungarian algorithm): the total, and each row's column. */
export function assign(cost: number[][]) {
  const rows = cost.length;
  if (!rows) return { total: 0, columns: [] as number[] };
  const columns = cost[0].length;
  if (rows > columns) return { total: Infinity, columns: [] as number[] };
  const u = new Array<number>(rows + 1).fill(0);
  const v = new Array<number>(columns + 1).fill(0);
  const owner = new Array<number>(columns + 1).fill(0);
  const way = new Array<number>(columns + 1).fill(0);
  for (let row = 1; row <= rows; row += 1) {
    owner[0] = row;
    let column = 0;
    const slack = new Array<number>(columns + 1).fill(Infinity);
    const used = new Array<boolean>(columns + 1).fill(false);
    do {
      used[column] = true;
      const current = owner[column];
      let delta = Infinity;
      let next = -1;
      for (let j = 1; j <= columns; j += 1) {
        if (used[j]) continue;
        const reduced = cost[current - 1][j - 1] - u[current] - v[j];
        if (reduced < slack[j]) {
          slack[j] = reduced;
          way[j] = column;
        }
        if (slack[j] < delta) {
          delta = slack[j];
          next = j;
        }
      }
      for (let j = 0; j <= columns; j += 1) {
        if (used[j]) {
          u[owner[j]] += delta;
          v[j] -= delta;
        } else slack[j] -= delta;
      }
      column = next;
    } while (owner[column] !== 0);
    do {
      const previous = way[column];
      owner[column] = owner[previous];
      column = previous;
    } while (column);
  }
  const chosen = new Array<number>(rows).fill(-1);
  for (let j = 1; j <= columns; j += 1) {
    if (owner[j]) chosen[owner[j] - 1] = j - 1;
  }
  return { total: -v[0], columns: chosen };
}

/** An impossible pairing costs more than any budget of 16 captures. */
const NEVER = 1000;

const enemy = (side: Side): Side => (side === WHITE ? BLACK : WHITE);
const missing = (board: Board, side: Side) =>
  16 - board.units.filter((unit) => unit.side === side).length;

/** What the permanent squares say about a board: who is shut where, and how many captures the pawns cannot have made. */
function cages(board: Board) {
  const blocked = permanentSquares(board);
  const sides = ([WHITE, BLACK] as const).map((side) => {
    const own = board.units.filter((unit) => unit.side === side);
    const rank = homeRank(side);
    const homes = HOMES.map((home) => {
      const square = at(home.file, rank);
      const reach = region(home.kind, square, blocked);
      return { ...home, square, reach };
    });
    const king = own.find((unit) => unit.kind === "k");
    const barred = kingBarriers(board, side, blocked);
    const kingReach = region("k", at(KING_FILE, rank), barred);
    const officers = own.filter((u) => u.kind !== "p" && u.kind !== "k");
    const pawns = own.filter((u) => u.kind === "p");
    // Shut in and not there: taken on its own square.
    const takenAtHome = homes.filter(
      (home) =>
        home.reach.size === 1 &&
        !officers.some((o) => o.kind === home.kind && o.square === home.square),
    );
    return {
      side,
      pawns,
      officers,
      homes,
      takenAtHome,
      kingFree: !!king && !!kingReach.seen[king.square],
    };
  });

  const budgets = sides.map(({ side }) => {
    const other = sides[enemy(side)];
    const reachable = freeFiles(board, side).map((file) =>
      pawnCaptures(side, file, blocked),
    );
    const forward = side === WHITE ? 1 : -1;
    // A pawn takes on a square only from the two squares diagonally behind it.
    const outOfPawnReach = other.takenAtHome.filter(({ file, square }) => {
      const behind = rankOf(square) - forward;
      return ![file - 1, file + 1].some(
        (f) =>
          onBoard(f, behind) &&
          reachable.some((cost) => cost[at(f, behind)] !== FAR),
      );
    }).length;
    return missing(board, enemy(side)) - outOfPawnReach;
  });

  return { blocked, sides, budgets };
}

/** Largest number of officers that can each be one of the originals. */
function originalsAmong(
  officers: Unit[],
  homes: ReturnType<typeof cages>["sides"][number]["homes"],
) {
  const taken = new Array<number>(homes.length).fill(-1);
  const place = (index: number, tried: boolean[]): boolean => {
    const officer = officers[index];
    for (let h = 0; h < homes.length; h += 1) {
      const home = homes[h];
      if (tried[h] || home.kind !== officer.kind) continue;
      if (!home.reach.seen[officer.square]) continue;
      tried[h] = true;
      if (taken[h] < 0 || place(taken[h], tried)) {
        taken[h] = index;
        return true;
      }
    }
    return false;
  };
  return officers.filter((_, index) =>
    place(index, new Array<boolean>(homes.length).fill(false)),
  ).length;
}

const pawnMatrix = (pawns: Unit[], costs: Uint8Array[]) =>
  pawns.map((pawn) =>
    costs.map((cost) => (cost[pawn.square] === FAR ? NEVER : cost[pawn.square])),
  );

const awayFromHome = (pawns: Unit[], side: Side) =>
  pawns.filter((pawn) => rankOf(pawn.square) !== pawnRank(side));

/**
 * Rule 1. The captures a side's pawns need to stand where they stand, from distinct start files,
 * against the number of enemy units gone.
 */
export function pawnAccount(fen: string) {
  const board = parseBoard(fen);
  const blocked = homePawns(board);
  return ([WHITE, BLACK] as const).map((side) => {
    const pawns = board.units.filter((u) => u.side === side && u.kind === "p");
    const costs = freeFiles(board, side).map((file) =>
      pawnCaptures(side, file, blocked),
    );
    const away = awayFromHome(pawns, side);
    const { total, columns } = assign(pawnMatrix(away, costs));
    const files = freeFiles(board, side);
    return {
      side,
      count: pawns.length,
      pawns: away.map((pawn, i) => ({
        square: pawn.square,
        from: files[columns[i]],
        captures: costs[columns[i]]?.[pawn.square] ?? FAR,
      })),
      needed: total,
      missing: missing(board, enemy(side)),
    };
  });
}

export const pawnCapturesAccounted = (fen: string) =>
  pawnAccount(fen).every(
    ({ count, needed, missing: gone }) => count <= 8 && needed <= gone,
  );

/**
 * Rule 2. A piece shut in at home never left, so another of its kind is promoted, one missing was taken there
 * and a king cannot stand outside the squares it can reach.
 */
export function cageAccount(fen: string) {
  const board = parseBoard(fen);
  const { blocked, sides, budgets } = cages(board);
  return sides.map(({ side, pawns, officers, homes, takenAtHome, kingFree }) => {
    const costs = freeFiles(board, side).map((file) =>
      pawnCaptures(side, file, blocked),
    );
    return {
      side,
      kingFree,
      count: pawns.length,
      promoted: officers.length - originalsAmong(officers, homes),
      needed: assign(pawnMatrix(awayFromHome(pawns, side), costs)).total,
      budget: budgets[side],
      missing: missing(board, enemy(side)),
      /** Squares of this side's own shut-in pieces that can only have been taken where they started. */
      takenAtHome: takenAtHome.map((home) => home.square),
      shut: homes.filter((h) => h.reach.size === 1).map((home) => home.square),
    };
  });
}

export const cagesRespected = (fen: string) =>
  cageAccount(fen).every(
    ({ kingFree, count, promoted, needed, budget: room }) =>
      kingFree && count + promoted <= 8 && needed <= room,
  );

/**
 * Rule 3. Every officer is one of the originals, or the pawn of its own start file walked to a promotion square
 * from which the officer can have reached where it stands; those walks and the pawns' own must fit the captures.
 */
export function promotionAccount(fen: string) {
  const board = parseBoard(fen);
  const { blocked, sides, budgets } = cages(board);
  return sides.map(({ side, pawns, officers, homes, kingFree }) => {
    const files = freeFiles(board, side);
    const costs = files.map((file) => pawnCaptures(side, file, blocked));
    const away = awayFromHome(pawns, side);
    const promotionRank = homeRank(enemy(side));
    const pawnRows = pawnMatrix(away, costs).map((row) => [
      ...row,
      ...homes.map(() => NEVER),
    ]);
    const officerRows = officers.map((officer) => {
      // Movement is symmetric, so the squares reachable from here are those this square is reachable from.
      const back = region(
        officer.kind as Exclude<Kind, "p">,
        officer.square,
        blocked,
      ).seen;
      return [
        ...costs.map((cost) => {
          let best = NEVER;
          for (let f = 0; f < 8; f += 1) {
            const square = at(f, promotionRank);
            if (back[square] && cost[square] !== FAR) {
              best = Math.min(best, cost[square]);
            }
          }
          return best;
        }),
        ...homes.map((home) =>
          home.kind === officer.kind && home.reach.seen[officer.square]
            ? 0
            : NEVER,
        ),
      ];
    });
    const matrix = [...pawnRows, ...officerRows];
    const { total, columns } = assign(matrix);
    return {
      side,
      kingFree,
      needed: total,
      budget: budgets[side],
      promoted: officers.flatMap((officer, i) => {
        const column = columns[away.length + i];
        return column < files.length
          ? [
              {
                kind: officer.kind,
                square: officer.square,
                from: files[column],
                captures: matrix[away.length + i][column],
              },
            ]
          : [];
      }),
    };
  });
}

export const promotionsAccounted = (fen: string) =>
  promotionAccount(fen).every(
    ({ kingFree, needed, budget: room }) => kingFree && needed <= room,
  );

/** The single-position rules, weakest first. `castling` is rule 4. */
export const POSITION_RULES = [
  ["castling", (fen: string) => castlingConsistent(parseBoard(fen))],
  ["pawn-captures", pawnCapturesAccounted],
  ["cage", cagesRespected],
  ["promotion", promotionsAccounted],
] as const;

export type RuleName =
  | (typeof POSITION_RULES)[number][0]
  | "no-earlier-move";

export const brokenRule = (fen: string) =>
  POSITION_RULES.find(([, holds]) => !holds(fen))?.[0] ?? null;

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w";
const positionKey = (fen: string) => fen.split(" ").slice(0, 4).join(" ");

export type Budget = { positions: number; spent: number };
export const budget = (positions: number): Budget => ({ positions, spent: 0 });

/**
 * Rule 5. Whether `fen`, which holds the position rules, also has `depth` earlier moves that each leave a position
 * holding them, or reaches the start. Running out of budget answers yes, which keeps the candidate.
 */
export function hasHistory(
  fen: string,
  depth: number,
  limit: Budget,
  memo = new Map<string, boolean>(),
): boolean {
  if (depth === 0 || fen.startsWith(START)) return true;
  const key = `${positionKey(fen)}|${depth}`;
  const known = memo.get(key);
  if (known !== undefined) return known;
  if (limit.spent >= limit.positions) return true;
  limit.spent += 1;
  let found = false;
  for (const step of enumerateRetroSteps(
    fen,
    (prior) => !brokenRule(prior),
    true,
  )) {
    if (hasHistory(step.prior, depth - 1, limit, memo)) {
      found = true;
      break;
    }
  }
  memo.set(key, found);
  return found;
}

export type Removal = {
  retro: Retro;
  prior: string;
  rule: RuleName;
  /** Earlier take-backs searched before the candidate died; 0 for a single-position rule. */
  depth: number;
};

export type Certificate = {
  fen: string;
  /** What the verifier's local rules leave. */
  candidates: number;
  removed: Removal[];
  survivors: { retro: Retro; prior: string }[];
  /** Whether rule 5 ran out of budget, which only ever leaves more survivors. */
  cutShort: boolean;
};

/**
 * Starts from the verifier's survivors and removes each one a rule proves impossible, looking `maxDepth` moves
 * further back. Stops short only in the safe direction: a candidate it cannot kill stays.
 * `chained` is for a `fen` built by an earlier take-back, as in `enumerateRetroSteps`.
 */
export function certify(
  fen: string,
  maxDepth: number,
  limit: Budget = budget(20_000),
  chained = false,
): Certificate {
  const removed: Removal[] = [];
  let survivors: { retro: Retro; prior: string }[] = [];
  let candidates = 0;
  for (const step of enumerateRetroSteps(fen, undefined, chained)) {
    candidates += 1;
    const rule = brokenRule(step.prior);
    if (rule) removed.push({ ...step, rule, depth: 0 });
    else survivors.push(step);
  }
  const memo = new Map<string, boolean>();
  for (let depth = 1; depth <= maxDepth && survivors.length > 1; depth += 1) {
    survivors = survivors.filter((step) => {
      if (hasHistory(step.prior, depth, limit, memo)) return true;
      removed.push({ ...step, rule: "no-earlier-move", depth });
      return false;
    });
  }
  return {
    fen,
    candidates,
    removed,
    survivors,
    cutShort: limit.spent >= limit.positions,
  };
}
