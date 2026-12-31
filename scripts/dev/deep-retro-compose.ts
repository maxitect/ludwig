import { appendFileSync } from "node:fs";
import { budget, brokenRule } from "../../src/puzzles/reverse-chess/deep-retro";
import { retroKey } from "../../src/puzzles/reverse-chess/engine";
import { certifyWithCages } from "../../src/puzzles/reverse-chess/locked-cage";
import { placementOf, BISHOP, BLACK, KING, KNIGHT, PAWN, QUEEN, ROOK } from "../../src/puzzles/reverse-chess/retro-board";

/**
 * T336. Builds positions in the shape that makes the published ones deep (the white king among black pawns that
 * have hardly moved, little else on the board) and keeps those left with one last move for a deep reason.
 *   tsx scripts/dev/deep-retro-compose.ts <seed> <seconds> <out.jsonl>
 */
const [seed = "1", seconds = "60", out = ".verification/T336/composed.jsonl"] = process.argv.slice(2);

let state = Number(seed) * 2654435761;
const random = () => {
  state = (Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
  return state / 4294967296;
};
const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)];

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
  return `${placementOf(cells)} b - - 0 1`;
}

const until = Date.now() + Number(seconds) * 1000;
const tally = { built: 0, legal: 0, one: 0, deep: 0 };
while (Date.now() < until) {
  const fen = compose();
  tally.built += 1;
  let certificate;
  try {
    if (brokenRule(fen)) continue;
    certificate = certifyWithCages(fen, 0, budget(1), 1);
    // The cheap rules first: only a position with a few candidates left is worth looking further into.
    if (certificate.candidates < 4 || certificate.survivors.length > 6 || !certificate.survivors.length) continue;
    tally.legal += 1;
    certificate = certifyWithCages(fen, 3, budget(1_500), 500);
  } catch {
    continue;
  }
  if (certificate.survivors.length !== 1 || certificate.cutShort) continue;
  tally.one += 1;
  const deepest = Math.max(0, ...certificate.removed.map(({ depth }) => depth));
  const cage = certificate.removed.some(({ rule }) => rule === "locked-cage");
  if (deepest < 2 && !cage) continue;
  tally.deep += 1;
  appendFileSync(out, `${JSON.stringify({ fen, last: retroKey(certificate.survivors[0].retro), candidates: certificate.candidates, deepest, cage })}\n`);
}
console.log(JSON.stringify({ seed, ...tally }));
