import { Chess } from "chess.js";
import type { Color, Move, PieceSymbol, Square } from "chess.js";
import type { ForwardMove } from "../_shared/chess-notation";
import { LETTER_BY_PIECE, toForward } from "./derive";
import type { Content, SolutionPly } from "./schema";

export type Retro = {
  from: Square;
  to: Square;
  uncapture?: PieceSymbol;
  unpromote?: boolean;
  special?: Exclude<SolutionPly["special"], "none">;
};

export type RetroRejection =
  | "no_piece_on_to"
  | "wrong_side"
  | "origin_occupied"
  | "non_moving_side_in_check"
  | "illegal_uncapture"
  | "illegal_unpromote"
  | "replay_mismatch"
  | "implausible_material"
  | "invalid_fen";

type Result<T> = ({ ok: true } & T) | { ok: false; reason: RetroRejection };

const COMPARED_FEN_FIELDS = 4;

function load(fen: string) {
  try {
    return new Chess(fen);
  } catch {
    return null;
  }
}

const other = (colour: Color): Color => (colour === "w" ? "b" : "w");
const backRank = (colour: Color) => (colour === "w" ? "1" : "8");

/** Builds the position before `retro`, or says why `retro` cannot have been the last move. */
function buildPrior(position: string, retro: Retro): Result<{ prior: string }> {
  const chess = load(position);
  if (!chess) return { ok: false, reason: "invalid_fen" };

  const [, , castling, , , fullmoveField] = position.split(" ");
  const mover = other(chess.turn());
  const { from, to, uncapture, unpromote, special } = retro;
  const onTo = chess.get(to);

  if (!onTo) return { ok: false, reason: "no_piece_on_to" };
  if (onTo.color !== mover) return { ok: false, reason: "wrong_side" };
  if (chess.get(from)) return { ok: false, reason: "origin_occupied" };

  if (uncapture) {
    const onBackRank = to[1] === "1" || to[1] === "8";
    if (
      uncapture === "k" ||
      special === "en_passant" ||
      (uncapture === "p" && onBackRank)
    ) {
      return { ok: false, reason: "illegal_uncapture" };
    }
  }

  if (unpromote) {
    const promoted = onTo.type !== "p" && onTo.type !== "k";
    if (!promoted || to[1] !== backRank(other(mover))) {
      return { ok: false, reason: "illegal_unpromote" };
    }
  }

  let enPassant = "-";
  let priorCastling = castling;
  chess.remove(to);
  chess.put({ type: unpromote ? "p" : onTo.type, color: mover }, from);

  if (uncapture) chess.put({ type: uncapture, color: other(mover) }, to);

  if (special === "en_passant") {
    if (onTo.type !== "p" || unpromote) {
      return { ok: false, reason: "replay_mismatch" };
    }
    const captured = `${to[0]}${from[1]}` as Square;
    if (chess.get(captured)) return { ok: false, reason: "origin_occupied" };
    chess.put({ type: "p", color: other(mover) }, captured);
    enPassant = to;
  }

  if (special === "castle") {
    const kingside = to[0] === "g";
    const rank = backRank(mover);
    const rookNow = `${kingside ? "f" : "d"}${rank}` as Square;
    const rookHome = `${kingside ? "h" : "a"}${rank}` as Square;
    const rook = chess.get(rookNow);
    if (onTo.type !== "k" || from !== `e${rank}` || rook?.type !== "r") {
      return { ok: false, reason: "replay_mismatch" };
    }
    if (chess.get(rookHome)) return { ok: false, reason: "origin_occupied" };
    chess.remove(rookNow);
    chess.put(rook, rookHome);
    const right = kingside ? "K" : "Q";
    const added = mover === "w" ? right : right.toLowerCase();
    priorCastling = [...(castling === "-" ? "" : castling), added]
      .sort((a, b) => "KQkq".indexOf(a) - "KQkq".indexOf(b))
      .join("");
  }

  const [placement] = chess.fen().split(" ");
  const fullmove = Number(fullmoveField) - (mover === "b" ? 1 : 0);
  return {
    ok: true,
    prior: [
      placement,
      mover,
      priorCastling,
      enPassant,
      0,
      Math.max(1, fullmove),
    ].join(" "),
  };
}

/** The side that did not just move (the one not to move in `prior`) must not be in check. */
export function validatePrior(prior: string): Result<unknown> {
  const chess = load(prior);
  if (!chess) return { ok: false, reason: "invalid_fen" };

  const fields = prior.split(" ");
  fields[1] = other(chess.turn());
  fields[3] = "-";
  const flipped = load(fields.join(" "));
  if (!flipped) return { ok: false, reason: "invalid_fen" };
  if (flipped.isCheck()) {
    return { ok: false, reason: "non_moving_side_in_check" };
  }
  return { ok: true };
}

/**
 * Plays `retro` forward from `prior` and compares placement, side to move, castling and en passant with `position`.
 * A `position` built by an earlier retro step has no en passant square of its own, so its "-" matches any square when `chained`.
 */
export function replayMatches(
  prior: string,
  retro: Retro,
  position: string,
  chained = false,
) {
  const chess = load(prior);
  const target = load(position);
  if (!chess || !target) return false;

  const promotion = retro.unpromote ? target.get(retro.to)?.type : undefined;
  try {
    chess.move({ from: retro.from, to: retro.to, promotion });
  } catch {
    return false;
  }

  const compared =
    chained && target.fen().split(" ")[3] === "-"
      ? COMPARED_FEN_FIELDS - 1
      : COMPARED_FEN_FIELDS;
  const key = (fen: string) => fen.split(" ").slice(0, compared).join(" ");
  return key(chess.fen()) === key(target.fen());
}

function confirmPrior(
  position: string,
  retro: Retro,
  prior: string,
  chained = false,
): Result<{ prior: string }> {
  const valid = validatePrior(prior);
  if (!valid.ok) return valid;

  if (!replayMatches(prior, retro, position, chained)) {
    return { ok: false, reason: "replay_mismatch" };
  }
  return { ok: true, prior };
}

export function applyRetro(
  position: string,
  retro: Retro,
  chained = false,
): Result<{ prior: string }> {
  const built = buildPrior(position, retro);
  return built.ok ? confirmPrior(position, retro, built.prior, chained) : built;
}

export const FILES = "abcdefgh";
const UNCAPTURE_CHOICES = ["q", "r", "b", "n", "p"] as const;
const KNIGHT_STEPS = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
] as const;
const ROOK_STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const BISHOP_STEPS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;
export const MAX_PAWNS = 8;

type Steps = readonly (readonly [number, number])[];
type Origin = { from: Square; uncapture: "optional" | "required" | "never" };

const squareAt = (file: number, rank: number) =>
  file >= 0 && file < 8 && rank >= 1 && rank <= 8
    ? (`${FILES[file]}${rank}` as Square)
    : null;

/** Maps a DB-shaped solution ply to a `Retro`. This is the only place the two shapes meet. */
export function toRetro(ply: Content["solutionPlies"][number]): Retro {
  return {
    from: `${ply.fromFile}${ply.fromRank}` as Square,
    to: `${ply.toFile}${ply.toRank}` as Square,
    ...(ply.uncapture && { uncapture: LETTER_BY_PIECE[ply.uncapture] }),
    ...(ply.unpromote && { unpromote: true }),
    ...(ply.special !== "none" && { special: ply.special }),
  };
}

/** The retro move that takes back a move chess.js has played. */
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

export const retroKey = ({ from, to, uncapture, unpromote, special }: Retro) =>
  [from, to, uncapture ?? "", unpromote ? "u" : "", special ?? ""].join(":");

function pawnOrigins(chess: Chess, to: Square, mover: Color): Origin[] {
  const forward = mover === "w" ? 1 : -1;
  const file = FILES.indexOf(to[0]);
  const rank = Number(to[1]);
  const origins: Origin[] = [];

  const back = squareAt(file, rank - forward);
  if (back && !chess.get(back)) {
    origins.push({ from: back, uncapture: "never" });
    const start = squareAt(file, rank - 2 * forward);
    if (rank === (mover === "w" ? 4 : 5) && start && !chess.get(start)) {
      origins.push({ from: start, uncapture: "never" });
    }
  }
  for (const side of [-1, 1]) {
    const diagonal = squareAt(file + side, rank - forward);
    if (diagonal && !chess.get(diagonal)) {
      origins.push({ from: diagonal, uncapture: "required" });
    }
  }
  return origins;
}

function steppedOrigins(
  chess: Chess,
  to: Square,
  steps: Steps,
  slide: boolean,
): Origin[] {
  const origins: Origin[] = [];
  const file = FILES.indexOf(to[0]);
  const rank = Number(to[1]);
  for (const [df, dr] of steps) {
    for (let n = 1; n < 8; n += 1) {
      const from = squareAt(file + df * n, rank + dr * n);
      if (!from || chess.get(from)) break;
      origins.push({ from, uncapture: "optional" });
      if (!slide) break;
    }
  }
  return origins;
}

function originsFor(chess: Chess, to: Square, type: PieceSymbol, mover: Color) {
  if (type === "n") return steppedOrigins(chess, to, KNIGHT_STEPS, false);
  if (type === "k") {
    return steppedOrigins(chess, to, [...ROOK_STEPS, ...BISHOP_STEPS], false);
  }
  if (type === "r") return steppedOrigins(chess, to, ROOK_STEPS, true);
  if (type === "b") return steppedOrigins(chess, to, BISHOP_STEPS, true);
  if (type === "q") {
    return steppedOrigins(chess, to, [...ROOK_STEPS, ...BISHOP_STEPS], true);
  }
  return pawnOrigins(chess, to, mover);
}

type Cell = { color: Color; type: PieceSymbol; square: string };

/**
 * Pawn count, back-rank pawns and promotion budget (bishop colour included) of `cells`.
 * Full reachability is not computed.
 */
export function materialPlausible(cells: Iterable<Cell>) {
  const count = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
  };
  const bishops = {
    w: { light: 0, dark: 0 },
    b: { light: 0, dark: 0 },
  };
  for (const { color, type, square } of cells) {
    count[color][type] += 1;
    if (type === "p" && (square[1] === "1" || square[1] === "8")) return false;
    if (type === "b") {
      const parity = (FILES.indexOf(square[0]) + Number(square[1])) % 2;
      bishops[color][parity ? "light" : "dark"] += 1;
    }
  }
  return (["w", "b"] as const).every((colour) => {
    const own = count[colour];
    const promotions =
      Math.max(0, own.q - 1) +
      Math.max(0, own.r - 2) +
      Math.max(0, own.n - 2) +
      Math.max(0, bishops[colour].light - 1) +
      Math.max(0, bishops[colour].dark - 1);
    return own.p <= MAX_PAWNS && own.p + promotions <= MAX_PAWNS;
  });
}

function hasPlausibleMaterial(prior: string) {
  const chess = load(prior);
  if (!chess) return false;
  return materialPlausible(chess.board().flat().filter((cell) => cell !== null));
}

/** `applyRetro` plus the material rules that every enumerated retro move must also pass. */
export function stepRetro(
  position: string,
  retro: Retro,
  chained = false,
): Result<{ prior: string }> {
  const result = applyRetro(position, retro, chained);
  if (!result.ok) return result;
  return hasPlausibleMaterial(result.prior)
    ? result
    : { ok: false, reason: "implausible_material" };
}

/**
 * Takes `retros` back one after another from `shown`, the position on the board.
 * Gives the position reached and the forward moves that the chain undoes, in the order they were played, or the first step that cannot be taken back.
 */
export function unwindChain(
  shown: string,
  retros: readonly Retro[],
):
  | { ok: true; last: string; forward: ForwardMove[] }
  | { ok: false; index: number; reason: RetroRejection } {
  let position = shown;
  const forward: ForwardMove[] = [];
  for (const [index, retro] of retros.entries()) {
    const result = stepRetro(position, retro, index > 0);
    if (!result.ok) return { ok: false, index, reason: result.reason };
    forward.unshift(toForward(retro, position));
    position = result.prior;
  }
  return { ok: true, last: position, forward };
}

/**
 * Every retro move that `stepRetro` accepts for `position`, with the prior position it produces.
 * `admit` is tested on each built prior before the costly validation, so a caller that wants only some priors skips the rest.
 * `chained` is passed on to `stepRetro`, for a `position` built by an earlier take-back.
 */
export function* enumerateRetroSteps(
  position: string,
  admit?: (prior: string) => boolean,
  chained = false,
): Generator<{ retro: Retro; prior: string }> {
  const chess = load(position);
  if (!chess) return;
  const mover = other(chess.turn());
  const promotionRank = backRank(other(mover));
  const enPassantRank = mover === "w" ? "6" : "3";
  const candidates: Retro[] = [];

  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell?.color !== mover) continue;
      const { square: to, type } = cell;
      const shapes: { unpromote: boolean; type: PieceSymbol }[] = [
        { unpromote: false, type },
      ];
      if (type !== "p" && type !== "k" && to[1] === promotionRank) {
        shapes.push({ unpromote: true, type: "p" });
      }

      for (const shape of shapes) {
        for (const { from, uncapture } of originsFor(
          chess,
          to,
          shape.type,
          mover,
        )) {
          const unpromote = shape.unpromote || undefined;
          const choices =
            uncapture === "never"
              ? [undefined]
              : uncapture === "required"
                ? UNCAPTURE_CHOICES
                : [undefined, ...UNCAPTURE_CHOICES];
          for (const choice of choices) {
            candidates.push({ from, to, uncapture: choice, unpromote });
          }
          if (
            shape.type === "p" &&
            !shape.unpromote &&
            uncapture === "required" &&
            to[1] === enPassantRank
          ) {
            candidates.push({ from, to, special: "en_passant" });
          }
        }
      }

      const rank = backRank(mover);
      if (type === "k" && (to === `g${rank}` || to === `c${rank}`)) {
        candidates.push({ from: `e${rank}` as Square, to, special: "castle" });
      }
    }
  }

  for (const candidate of candidates) {
    const built = buildPrior(position, candidate);
    if (!built.ok || (admit && !admit(built.prior))) continue;
    const step = confirmPrior(position, candidate, built.prior, chained);
    if (!step.ok || !hasPlausibleMaterial(step.prior)) continue;
    const { from, to, uncapture, unpromote, special } = candidate;
    yield {
      retro: {
        from,
        to,
        ...(uncapture && { uncapture }),
        ...(unpromote && { unpromote }),
        ...(special && { special }),
      },
      prior: step.prior,
    };
  }
}

/** Every retro move that `stepRetro` accepts for `position`. */
export const enumerateRetro = (position: string, chained = false) =>
  Array.from(
    enumerateRetroSteps(position, undefined, chained),
    ({ retro }) => retro,
  );
