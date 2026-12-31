import { Chess, type Move } from "chess.js";
import { certify } from "./deep-retro";
import {
  isStartingPlacement,
  reproducesFromStart,
  satisfiesGoal,
  toFen,
} from "./derive";
import {
  enumerateRetro,
  enumerateRetroSteps,
  retroKey,
  retroOf,
  toRetro,
  unwindChain,
  type Retro,
} from "./engine";
import { minRetroMoves } from "./goal-bound";
import { proofGames } from "./proof-search";
import type { Content, PositionGoal } from "./schema";

const MAX_REPORTED_CHAINS = 2;
const MAX_PROOF_POSITIONS = 5_000_000;
const MAX_LOOK_BACK = 2;
const MIN_PROOF_STEPS = 2;

function mismatch(
  label: "ply" | "chain",
  authored: Retro[],
  survivor: Retro[],
) {
  const keys = (chain: Retro[]) => chain.map(retroKey).join(" ");
  return new Error(
    `authored ${label} does not match unique survivor (authored ${keys(authored)}, survivor ${keys(survivor)})`,
  );
}

const fenKey = (fen: string) => fen.split(" ").slice(0, 4).join(" ");

/**
 * The rules show that there is at most one last move. That there is one rests on the position being reachable,
 * so the authored game is replayed: from the standard start to the position, ending with the answer.
 */
export function verifyGame(fen: string, authored: Retro, workings: string | undefined) {
  const moves = (workings ?? "")
    .replace(/\d+\.+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!moves.length) {
    throw new Error(
      "meta.workings must give the game from the starting position that reaches this position",
    );
  }
  const chess = new Chess();
  let last: Move | undefined;
  for (const [index, move] of moves.entries()) {
    try {
      last = chess.move(move);
    } catch {
      throw new Error(
        `the game in meta.workings does not replay: move ${index + 1} (${move}) is not legal`,
      );
    }
  }
  if (fenKey(chess.fen()) !== fenKey(new Chess(fen).fen())) {
    throw new Error(
      `the game in meta.workings does not replay to the position: it ends at ${fenKey(chess.fen())}`,
    );
  }
  if (!last || retroKey(retroOf(last)) !== retroKey(authored)) {
    throw new Error(
      `the last move of the game in meta.workings (${last?.san}) is not the answer`,
    );
  }
}

/** The current rules first. Only where they leave more than one move do the whole-history rules of `deep-retro.ts` decide. */
function verifyLastMove(
  fen: string,
  authored: Retro,
  proofSteps: string[] | undefined,
  workings: string | undefined,
) {
  const local = enumerateRetro(fen);
  if (local.length === 1) {
    if (retroKey(local[0]) !== retroKey(authored)) {
      throw mismatch("ply", [authored], [local[0]]);
    }
    if (proofSteps) {
      throw new Error(
        "proofSteps are only for a last move that looking one move back cannot settle",
      );
    }
    return;
  }
  const found = `expected exactly 1 surviving retro move, found ${local.length}`;
  if (!local.length) throw new Error(found);
  const { survivors, cutShort } = certify(fen, MAX_LOOK_BACK);
  if (cutShort) {
    throw new Error(`${found}; the whole-history rules ran out of budget`);
  }
  if (survivors.length !== 1) {
    const left = survivors.map(({ retro }) => retroKey(retro)).join(" ");
    throw new Error(
      `${found}; the whole-history rules leave ${survivors.length} (${left})`,
    );
  }
  if (retroKey(survivors[0].retro) !== retroKey(authored)) {
    throw mismatch("ply", [authored], [survivors[0].retro]);
  }
  if ((proofSteps?.length ?? 0) < MIN_PROOF_STEPS) {
    throw new Error(
      `a last move settled by the whole history needs at least ${MIN_PROOF_STEPS} proofSteps`,
    );
  }
  verifyGame(fen, authored, workings);
}

const positionKey = (fen: string) => fen.split(" ").slice(0, 4).join(" ");

/**
 * Every chain of `length` retro moves from `fen` whose last prior position meets `goal`, stopping after `limit`.
 * Exact: a branch is dropped only when `minRetroMoves` proves the goal out of reach in the moves left,
 * or when the same position was already searched to the same depth and held no chain.
 */
export function goalChains(
  fen: string,
  length: number,
  goal: PositionGoal,
  limit: number,
) {
  const found: Retro[][] = [];
  const barren = new Set<string>();

  const viable = (prior: string, left: number) =>
    left === 0
      ? satisfiesGoal(prior, goal)
      : !barren.has(`${positionKey(prior)}|${left}`) &&
        minRetroMoves(prior, goal) <= left;

  const walk = (position: string, chain: Retro[], left: number) => {
    let reached = false;
    for (const step of enumerateRetroSteps(
      position,
      (prior) => viable(prior, left - 1),
      chain.length > 0,
    )) {
      if (found.length >= limit) return true;
      const next = [...chain, step.retro];
      if (left === 1) {
        found.push(next);
        reached = true;
      } else if (walk(step.prior, next, left - 1)) {
        reached = true;
      }
    }
    if (!reached) barren.add(`${positionKey(position)}|${left}`);
    return reached;
  };

  if (minRetroMoves(fen, goal) <= length) walk(fen, [], length);
  return found;
}

/** Exactly one chain of the authored length may reach the goal, and it must be the authored one. */
function verifyUnwind(fen: string, chain: Retro[], goal: PositionGoal) {
  const chains = goalChains(fen, chain.length, goal, MAX_REPORTED_CHAINS);
  if (chains.length !== 1) {
    const count = chains.length ? `at least ${chains.length}` : "0";
    throw new Error(
      `expected exactly 1 chain of ${chain.length} retro moves reaching the goal, found ${count}`,
    );
  }
  const survivor = chains[0];
  if (survivor.map(retroKey).join() !== chain.map(retroKey).join()) {
    throw mismatch("chain", chain, survivor);
  }
}

/** Plies from the starting position to a position, which is all that its move number and side to move say. */
const plyCountOf = ({ fullmove, sideToMove }: Content) =>
  2 * (fullmove - 1) + (sideToMove === "black" ? 1 : 0);

const gameKey = (game: { from: string; to: string; promotion?: string }[]) =>
  game
    .map(({ from, to, promotion }) => `${from}${to}${promotion ?? ""}`)
    .join(" ");

/**
 * Exactly one game from the standard start may reach the position in the authored number of plies, and it must be the authored one.
 * Searching forward from the start finds it where a backward search from a middle game would not finish.
 */
function verifyProofGame(content: Content, fen: string, chain: Retro[]) {
  const plies = plyCountOf(content);
  if (chain.length !== plies) {
    throw new Error(
      `a proof game needs ${plies} plies (2 * (fullmove - 1), plus 1 when Black is to move), found ${chain.length}`,
    );
  }
  const unwound = unwindChain(fen, chain);
  if (!unwound.ok) {
    throw new Error(
      `authored ply ${unwound.index + 1} cannot be taken back (${unwound.reason})`,
    );
  }
  if (
    !isStartingPlacement(unwound.last) ||
    !reproducesFromStart(unwound.forward, fen)
  ) {
    throw new Error(
      "authored chain, read forward from the starting position, does not reproduce the position",
    );
  }
  const games = proofGames(fen, plies, MAX_REPORTED_CHAINS, {
    maxPositions: MAX_PROOF_POSITIONS,
  });
  if (games.length !== 1) {
    const count = games.length ? `at least ${games.length}` : "0";
    throw new Error(
      `expected exactly 1 game of ${plies} plies from the starting position, found ${count}`,
    );
  }
  if (gameKey(games[0]) !== gameKey(unwound.forward)) {
    throw new Error(
      `authored chain does not match the unique game (authored ${gameKey(unwound.forward)}, found ${gameKey(games[0])})`,
    );
  }
}

/** Throws unless the puzzle's authored retro moves are its unique solution. */
export function verifyReverseChess(
  content: Content,
  { workings }: { workings?: string } = {},
) {
  const fen = toFen({
    ...content,
    enPassantFile: content.enPassantFile ?? null,
  });
  const chain = content.solutionPlies.map(toRetro);
  if (content.mode === "unwind") {
    if (content.proofSteps) throw new Error("proofSteps are for last_move puzzles");
    if (!content.goal) throw new Error("unwind puzzles need a goal");
    return content.goal.kind === "initial_position"
      ? verifyProofGame(content, fen, chain)
      : verifyUnwind(fen, chain, content.goal);
  }
  if (chain.length !== 1) {
    throw new Error("last_move puzzles need exactly 1 solution ply");
  }
  return verifyLastMove(fen, chain[0], content.proofSteps, workings);
}
