import { appendFileSync } from "node:fs";
import { budget, brokenRule } from "../../src/puzzles/reverse-chess/deep-retro";
import { retroKey } from "../../src/puzzles/reverse-chess/engine";
import { certifyWithCages, lockedCage } from "../../src/puzzles/reverse-chess/locked-cage";
import { placementOf, BISHOP, BLACK, KING, KNIGHT, PAWN, QUEEN, ROOK } from "../../src/puzzles/reverse-chess/retro-board";

/**
 * T336. Builds positions in the shape that makes the published ones deep (the white king among black pawns that
 * have hardly moved, little else on the board) and keeps those left with one last move for a deep reason.
 *   tsx scripts/dev/deep-retro-compose.ts <seed> <seconds> <out.jsonl> [bare|crowded]
 *   tsx scripts/dev/deep-retro-compose.ts check "<FEN>"    # whether a board built by hand would be kept
 * `crowded` keeps most of White's army at home, so that little is missing and a game is far easier to find.
 */
const [seed = "1", seconds = "60", out = "composed.jsonl", shape = "bare"] =
  process.argv.slice(2);

let state = Number(seed) * 2654435761;
const random = () => {
  state = (Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
  return state / 4294967296;
};
const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)];

/** White's own men on their own squares, most of them, one officer fewer for each already in Black's camp. */
function fillHome(cells: Uint8Array, put: (square: number, piece: number) => boolean) {
  const away = [...cells].filter((piece) => piece && piece < BLACK);
  [ROOK, KNIGHT, BISHOP, QUEEN, 0, BISHOP, KNIGHT, ROOK].forEach((piece, file) => {
    const spent = away.indexOf(piece);
    if (spent >= 0) away.splice(spent, 1);
    else if (piece && random() < 0.85) put(file, piece);
  });
  for (let file = 0; file < 8; file += 1) {
    const roll = random();
    if (roll < 0.75) put(8 + file, PAWN);
    else if (roll < 0.9) put((roll < 0.83 ? 16 : 24) + file, PAWN);
  }
}

function compose() {
  const cells = new Uint8Array(64);
  const put = (square: number, piece: number) => {
    if (cells[square]) return false;
    cells[square] = piece;
    return true;
  };
  // Black's pawns: mostly at home, a few one or two steps on, one or two gone.
  for (let file = 0; file < 8; file += 1) {
    const roll = random();
    const rank = roll < 0.65 ? 6 : roll < 0.85 ? 5 : roll < 0.9 ? 4 : -1;
    if (rank < 0) continue;
    const across = rank < 6 && random() < 0.15 ? pick([-1, 1]) : 0;
    if (file + across >= 0 && file + across < 8) put(rank * 8 + file + across, BLACK + PAWN);
  }
  const deep = () => pick([56, 57, 58, 59, 60, 61, 62, 63, 48, 49, 50, 51, 52, 53, 54, 55, 40, 41, 42, 43, 44, 45, 46, 47]);
  const place = (piece: number) => {
    for (let tries = 0; tries < 20; tries += 1) if (put(deep(), piece)) return;
  };
  place(BLACK + KING);
  place(KING);
  for (let n = Math.floor(random() * 4); n > 0; n -= 1) place(BLACK + pick([BISHOP, BISHOP, KNIGHT, ROOK, QUEEN]));
  for (let n = 1 + Math.floor(random() * 3); n > 0; n -= 1) place(pick([BISHOP, ROOK, ROOK, KNIGHT, QUEEN, PAWN]));
  if (shape === "crowded") fillHome(cells, put);
  return `${placementOf(cells)} b - - 0 1`;
}

/** Published problems 133 and 128 have 11 and 22 candidates, and 6 here would drop both. */
const MOST_SURVIVORS = 22;

/** Why a board is dropped, or what it holds. Every way out is counted, so a zero can be traced to its cause. */
function judge(fen: string) {
  const rule = brokenRule(fen);
  if (rule) return `breaks ${rule}`;
  const first = certifyWithCages(fen, 0, budget(1), 1);
  if (!first.candidates) return "no last move";
  // The cheap rules first: only a position with a few candidates left is worth looking further into.
  if (first.candidates < 4) return "under 4 candidates";
  if (!first.survivors.length) return "no survivor";
  if (first.survivors.length > MOST_SURVIVORS) return "too many survivors";
  const { candidates, survivors, removed, cutShort } = certifyWithCages(fen, 3, budget(1_500), 500);
  if (survivors.length !== 1) return survivors.length ? "still several" : "no survivor";
  if (cutShort) return "look-ahead ran out";
  // The one move left says nothing if no game reaches the board, or the board before that move.
  const [{ retro, prior }] = survivors;
  if (lockedCage(fen).locked || lockedCage(prior).locked) return "unreachable";
  const deepest = Math.max(0, ...removed.map(({ depth }) => depth));
  const cage = removed.some((removal) => removal.rule === "locked-cage");
  if (deepest < 2 && !cage) return "one last move, not deep";
  return { fen, last: retroKey(retro), candidates, deepest, cage };
}

if (seed === "check") {
  console.log(JSON.stringify(judge(seconds)));
  process.exit(0);
}

const until = Date.now() + Number(seconds) * 1000;
const tally: Record<string, number> = { built: 0, deep: 0 };
while (Date.now() < until) {
  tally.built += 1;
  let verdict;
  try {
    verdict = judge(compose());
  } catch {
    verdict = "illegal board";
  }
  if (typeof verdict === "string") {
    tally[verdict] = (tally[verdict] ?? 0) + 1;
    continue;
  }
  tally.deep += 1;
  appendFileSync(out, `${JSON.stringify(verdict)}\n`);
}
console.log(JSON.stringify({ seed, shape, ...tally }));
