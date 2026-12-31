import { Chess, type Move } from "chess.js";
import { brokenRule, budget, hasHistory } from "../deep-retro";
import { stepRetro, type Retro } from "../engine";

export const retroOf = (move: Move): Retro => ({
  from: move.from,
  to: move.to,
  ...(move.captured && !move.isEnPassant() && { uncapture: move.captured }),
  ...(move.promotion && { unpromote: true }),
  ...(move.isEnPassant() && { special: "en_passant" }),
  ...((move.isKingsideCastle() || move.isQueensideCastle()) && {
    special: "castle",
  }),
});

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
