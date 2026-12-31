import {
  brokenRule,
  budget,
  hasHistory,
} from "../../src/puzzles/reverse-chess/deep-retro";

/**
 * T328. The fifty-move question, measurement only: a breadth-first search back over reversible take-backs (no capture,
 * no pawn move, no promotion) until a named irreversible take-back first becomes possible.
 *   tsx scripts/dev/deep-retro-fifty.ts <sunyer|plaksin|plaksin-free> <max-states> [history-depth]
 *
 * A depth of -1 looks for no take-back at all, to size the set of reversible histories.
 * A take-back counts only when the position it gives holds rules 1 to 4 and has `history-depth` earlier moves.
 */
type Target = {
  fen: string;
  /** Holds when the take-back that ends the reversible tail is possible: pawn or promoted piece on `from`, `to` empty. */
  piece: string;
  on: string;
  to: string;
  published: string;
};

const PLAKSIN = "nB3RbN/1kppppq1/1p4p1/1P3p2/Bp3P1n/4PrbP/2PP1rP1/R3K3 w";
const TARGETS: Record<string, Target> = {
  // Read from an image and not confirmed against a published diagram.
  sunyer: {
    fen: "8/3p2pK/1p1p2p1/b7/QP1N4/RPP4P/RBpPPP1p/b1Bk4 b -",
    piece: "b",
    on: "a1",
    to: "a2",
    published: "at least 50 White moves after a2-a1=B",
  },
  plaksin: {
    fen: `${PLAKSIN} Q`,
    piece: "P",
    on: "f4",
    to: "f3",
    published: "50 moves since f3-f4, counting 0-0-0, White having castling rights",
  },
  "plaksin-free": {
    fen: `${PLAKSIN} -`,
    piece: "P",
    on: "f4",
    to: "f3",
    published: "fewer than 50 moves once wKe1 and wRa1 may move",
  },
};

const [name, cap = "2000000", depthArg = "0"] = process.argv.slice(2);
const target = TARGETS[name];
if (!target) throw new Error("usage: deep-retro-fifty.ts <sunyer|plaksin|plaksin-free> <max-states>");

const square = (text: string) => (Number(text[1]) - 1) * 8 + "abcdefgh".indexOf(text[0]);
const [placement, turn, rights] = target.fen.split(" ");
const start = new Array<string>(64).fill(".");
placement.split("/").forEach((row, i) => {
  let file = 0;
  for (const char of row) {
    if (char >= "1" && char <= "8") file += Number(char);
    else start[(7 - i) * 8 + file++] = char;
  }
});
/** Squares whose piece holds a castling right and so has never moved. */
const frozen = new Set(
  [...rights].flatMap((r) =>
    r === "-" ? [] : r === "K" ? [4, 7] : r === "Q" ? [4, 0] : r === "k" ? [60, 63] : [60, 56],
  ),
);

const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const JUMP = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const RAYS: Record<string, number[][]> = { r: ORTH, b: DIAG, q: [...ORTH, ...DIAG], k: [...ORTH, ...DIAG], n: JUMP };
const SLIDES = new Set(["r", "b", "q"]);
const isWhite = (piece: string) => piece < "a";
const at = (s: number, df: number, dr: number) => {
  const f = (s & 7) + df;
  const r = (s >> 3) + dr;
  return f >= 0 && f < 8 && r >= 0 && r < 8 ? r * 8 + f : -1;
};

/** Whether the `white` side attacks `s`. */
function attacked(board: string, s: number, white: boolean) {
  const own = (p: string) => (white ? p.toUpperCase() : p);
  const forward = white ? 1 : -1;
  for (const df of [-1, 1]) {
    const from = at(s, df, -forward);
    if (from >= 0 && board[from] === own("p")) return true;
  }
  for (const [df, dr] of JUMP) {
    const from = at(s, df, dr);
    if (from >= 0 && board[from] === own("n")) return true;
  }
  for (const [rays, sliders] of [[ORTH, "rq"], [DIAG, "bq"]] as const) {
    for (const [df, dr] of rays) {
      for (let n = 1; n < 8; n++) {
        const from = at(s, df * n, dr * n);
        if (from < 0) break;
        const piece = board[from];
        if (piece === ".") continue;
        if (piece.toLowerCase() === "k" ? n === 1 && piece === own("k") : [...sliders].some((p) => piece === own(p))) return true;
        break;
      }
    }
  }
  return false;
}

const moved = (board: string, from: number, to: number) => {
  const cells = board.split("");
  cells[to] = cells[from];
  cells[from] = ".";
  return cells.join("");
};

/** Every position one reversible half-move before `board`, `white` being the side that moved into it. */
function* earlier(board: string, white: boolean) {
  const check = (prior: string) => !attacked(prior, prior.indexOf(white ? "k" : "K"), white);
  for (let s = 0; s < 64; s++) {
    const piece = board[s];
    if (piece === "." || isWhite(piece) !== white || frozen.has(s)) continue;
    const kind = piece.toLowerCase();
    if (kind === "p") continue;
    for (const [df, dr] of RAYS[kind]) {
      for (let n = 1; n < 8; n++) {
        const from = at(s, df * n, dr * n);
        if (from < 0 || board[from] !== ".") break;
        const prior = moved(board, s, from);
        if (check(prior)) yield prior;
        if (!SLIDES.has(kind)) break;
      }
    }
  }
}

const DEPTH = Number(depthArg);

const fenOf = (board: string, sideToMove: boolean) => {
  const rows = [];
  for (let rank = 7; rank >= 0; rank--) {
    rows.push(board.slice(rank * 8, rank * 8 + 8).replace(/\.+/g, (gap) => String(gap.length)));
  }
  const castling = rights;
  return `${rows.join("/")} ${sideToMove ? "w" : "b"} ${castling} - 0 1`;
};

/** The position before the irreversible take-back, if the rules let it stand. */
function goal(board: string, white: boolean) {
  if (DEPTH < 0) return false;
  const from = square(target.on);
  const to = square(target.to);
  if (board[from] !== target.piece || board[to] !== "." || isWhite(target.piece) !== white) return false;
  const cells = board.split("");
  cells[from] = ".";
  cells[to] = white ? "P" : "p";
  const prior = cells.join("");
  if (attacked(prior, prior.indexOf(white ? "k" : "K"), white)) return false;
  legalTakeBacks += 1;
  const fen = fenOf(prior, white);
  if (brokenRule(fen)) return false;
  return hasHistory(fen, DEPTH, budget(400));
}
let legalTakeBacks = 0;
let firstLegal: number | null = null;

function search() {
  const started = performance.now();
  const seen = new Set<string>();
  let frontier = [start.join("")];
  /** The side that made the move being taken back. */
  let white = turn === "b";
  seen.add(`${frontier[0]}${white}`);
  const sizes: number[] = [];
  for (let ply = 0; frontier.length; ply++) {
    sizes.push(frontier.length);
    const found = frontier.some((board) => goal(board, white));
    if (legalTakeBacks && firstLegal === null) firstLegal = ply;
    if (found) {
      return { outcome: "irreversible take-back possible", plies: ply, sizes, states: seen.size, started };
    }
    const next: string[] = [];
    for (const board of frontier) {
      for (const prior of earlier(board, white)) {
        const key = `${prior}${!white}`;
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(prior);
      }
      if (seen.size > Number(cap)) {
        return { outcome: "state budget reached", plies: ply, sizes, states: seen.size, started };
      }
    }
    frontier = next;
    white = !white;
  }
  return { outcome: "search closed without the take-back", plies: sizes.length, sizes, states: seen.size, started };
}

const { started, sizes, ...result } = search();
console.log(
  JSON.stringify({
    name,
    published: target.published,
    ...result,
    firstLegal,
    legalTakeBacks,
    depth: DEPTH,
    levelSizes: sizes,
    seconds: Math.round((performance.now() - started) / 1000),
  }),
);
