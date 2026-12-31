import { Chess } from "chess.js";
import { brokenRule, budget, hasHistory } from "../deep-retro";
import { retroKey, retroOf, stepRetro, type Retro } from "../engine";
import type { RetroMove } from "../retro-board";

export { retroOf };

const name = (square: number) =>
  `${"abcdefgh"[square & 7]}${(square >> 3) + 1}` as Retro["from"];

/** A move of the compact generator, in the engine's shape. */
export const asRetro = (move: RetroMove): Retro => ({
  from: name(move.from),
  to: name(move.to),
  ...(move.uncapture && { uncapture: (["p", "n", "b", "r", "q"] as const)[move.uncapture - 1] }),
  ...(move.unpromote && { unpromote: true }),
  ...(move.enPassant && { special: "en_passant" as const }),
  ...(move.castle && { special: "castle" as const }),
});

export const matchesRetro = (move: RetroMove, key: string) =>
  retroKey(asRetro(move)) === key;

/** Replays `uci` from the start, throwing on an illegal move, and requires the placement and side of `fen`. */
export function gameEndsAt(uci: string[], fen: string) {
  const chess = new Chess();
  const played = uci.map((lan) =>
    chess.move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] }),
  );
  const [placement, turn] = chess.fen().split(" ");
  const [wanted, side] = fen.split(" ");
  if (placement !== wanted || turn !== side) {
    throw new Error(`The game ends at ${chess.fen()}, not ${fen}`);
  }
  return { fen: chess.fen(), last: retroOf(played.at(-1)!) };
}

export type Tally = {
  games: number;
  plies: number;
  stepped: number;
  lookedBack: number;
  rejections: string[];
};

export const emptyTally = (): Tally => ({
  games: 0,
  plies: 0,
  stepped: 0,
  lookedBack: 0,
  rejections: [],
});

/**
 * Replays one game. Every rule must accept the true prior position at every ply. At every `stepEvery`-th ply the
 * engine must also build that take-back and the rules accept what it built; at every `historyEvery`-th ply rule 5
 * must accept it too.
 */
export function checkGame(
  uci: string[],
  tally: Tally,
  { stepEvery, historyEvery }: { stepEvery: number; historyEvery: number },
) {
  const chess = new Chess();
  tally.games += 1;
  uci.forEach((lan, index) => {
    const before = chess.fen();
    const broken = brokenRule(before);
    if (broken) tally.rejections.push(`${broken}: ${before}`);
    const move = chess.move({
      from: lan.slice(0, 2),
      to: lan.slice(2, 4),
      promotion: lan[4],
    });
    tally.plies += 1;
    const looksBack = (index + 1) % historyEvery === 0;
    if (index % stepEvery !== 0 && !looksBack) return;
    const fields = chess.fen().split(" ");
    fields[4] = "0";
    const taken = stepRetro(fields.join(" "), retroOf(move));
    tally.stepped += 1;
    if (!taken.ok) {
      tally.rejections.push(`engine ${taken.reason}: ${before} ${lan}`);
      return;
    }
    const rule = brokenRule(taken.prior);
    if (rule) tally.rejections.push(`${rule} (built): ${taken.prior}`);
    else if (looksBack) {
      tally.lookedBack += 1;
      const depth = 1 + (tally.lookedBack % 3);
      if (!hasHistory(taken.prior, depth, budget(2_000))) {
        tally.rejections.push(`no-earlier-move ${depth}: ${taken.prior}`);
      }
    }
  });
}
