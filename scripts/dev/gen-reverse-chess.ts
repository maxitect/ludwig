import { createReadStream, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Chess, type Move } from "chess.js";
import {
  enumerateRetro,
  retroKey,
  type Retro,
} from "../../src/puzzles/reverse-chess/engine";

/**
 * T212 spike. Finds Mode A positions whose last move the verifier proves unique, from two candidate sources.
 *   tsx scripts/dev/gen-reverse-chess.ts random <seconds> <out.json> [seed]
 *   tsx scripts/dev/gen-reverse-chess.ts captures <seconds> <out.json> [seed]   (random play that prefers captures and promotions)
 *   tsx scripts/dev/gen-reverse-chess.ts lichess <seconds> <out.json> <games.pgn>
 *   tsx scripts/dev/gen-reverse-chess.ts lichess-forcing <seconds> <out.json> <games.pgn>   (only captures and promotions that give check)
 */

type Kept = {
  fen: string;
  ply: number;
  answer: string;
  themes: string[];
  mobile: number;
  trivial: boolean;
  pieces: number;
  motif: string;
  site?: string;
};

const [source, seconds, out, extra] = process.argv.slice(2);
const budgetMs = Number(seconds) * 1000;
const usage =
  "usage: tsx scripts/dev/gen-reverse-chess.ts <random|captures|lichess|lichess-forcing> <seconds> <out.json> [seed | games.pgn]";
if (!(budgetMs > 0) || !out || (source?.startsWith("lichess") && !extra)) {
  throw new Error(usage);
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const toRetro = (move: Move): Retro => ({
  from: move.from,
  to: move.to,
  ...(move.captured && !move.isEnPassant() && { uncapture: move.captured }),
  ...(move.promotion && { unpromote: true }),
  ...(move.isEnPassant() && { special: "en_passant" as const }),
  ...(move.isKingsideCastle() || move.isQueensideCastle()
    ? { special: "castle" as const }
    : {}),
});

/** Mover pieces that have any pseudo-legal forward move: a proxy for how many pieces could have just moved. */
function mobilePieces(fen: string) {
  const parts = fen.split(" ");
  parts[1] = parts[1] === "w" ? "b" : "w";
  parts[3] = "-";
  let chess: Chess;
  try {
    chess = new Chess(parts.join(" "), { skipValidation: true });
  } catch {
    return 0;
  }
  const mover = parts[1];
  let count = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell?.color === mover && chess.moves({ square: cell.square }).length)
        count++;
    }
  }
  return count;
}

const stats = { tried: 0, kept: 0, ms: 0, games: 0 };
let currentSite: string | undefined;
const kept: Kept[] = [];
const seen = new Set<string>();
const histogram = {
  ply: {} as Record<string, number>,
  theme: {} as Record<string, number>,
  survivors: {} as Record<string, number>,
  motif: {} as Record<string, number>,
};

/** Piece that moved, what it took or became, and whether the check is double or discovered. */
function motifOf(fen: string, last: Move) {
  const chess = new Chess(fen);
  const king = chess
    .board()
    .flat()
    .find((cell) => cell?.type === "k" && cell.color === chess.turn());
  const checkers = king ? chess.attackers(king.square, last.color) : [];
  const parts: string[] = [last.piece.toUpperCase()];
  if (last.isEnPassant()) parts.push("en passant");
  else if (last.captured) parts.push(`takes ${last.captured}`);
  if (last.promotion) parts.push(`promotes to ${last.promotion}`);
  if (last.isKingsideCastle() || last.isQueensideCastle()) parts.push("castles");
  if (chess.inCheck()) {
    const movedGivesCheck = checkers.includes(last.to);
    if (checkers.length > 1) parts.push(movedGivesCheck ? "double check" : "double discovered check");
    else if (!movedGivesCheck) parts.push("discovered check");
    else parts.push("check");
  }
  return parts.join(" ");
}

function consider(fen: string, plyCount: number, last: Move) {
  stats.tried++;
  const key = fen.split(" ").slice(0, 4).join(" ");
  if (seen.has(key)) return;
  seen.add(key);
  const survivors = enumerateRetro(fen);
  const bucket = `${last.captured ? "capture" : last.promotion ? "promotion" : "quiet"}:${Math.min(survivors.length, 4)}${survivors.length >= 4 ? "+" : ""}`;
  histogram.survivors[bucket] = (histogram.survivors[bucket] ?? 0) + 1;
  if (survivors.length !== 1) return;
  if (retroKey(survivors[0]) !== retroKey(toRetro(last))) {
    throw new Error(`unique survivor is not the played move: ${fen}`);
  }
  const chess = new Chess(fen);
  const themes: string[] = [];
  if (last.captured) themes.push("capture");
  if (last.promotion) themes.push("promotion");
  if (last.isEnPassant()) themes.push("en passant");
  if (last.isKingsideCastle() || last.isQueensideCastle())
    themes.push("castling");
  if (chess.inCheck()) themes.push("check");
  const mobile = mobilePieces(fen);
  const epGiven = fen.split(" ")[3] !== "-";
  if (epGiven) themes.push("ep square shown");
  const quiet = !last.captured && !last.promotion;
  const trivial = epGiven || mobile <= 1 || (quiet && chess.inCheck());
  const motif = motifOf(fen, last);
  const pieces = fen.split(" ")[0].replace(/[^a-zA-Z]/g, "").length;
  stats.kept++;
  kept.push({
    fen,
    ply: plyCount,
    answer: last.san,
    themes,
    mobile,
    trivial,
    pieces,
    motif,
    site: currentSite,
  });
  histogram.motif[motif] = (histogram.motif[motif] ?? 0) + 1;
  const band = `${Math.floor(plyCount / 10) * 10}-${Math.floor(plyCount / 10) * 10 + 9}`;
  histogram.ply[band] = (histogram.ply[band] ?? 0) + 1;
  for (const theme of themes.length ? themes : ["quiet"])
    histogram.theme[theme] = (histogram.theme[theme] ?? 0) + 1;
}

const fenAt = (chess: Chess) => {
  const parts = chess.fen().split(" ");
  parts[4] = "0";
  return parts.join(" ");
};

function fromRandomPlay(deadline: number) {
  const next = rng(Number(extra ?? 1));
  while (performance.now() < deadline) {
    const chess = new Chess();
    const length = 12 + Math.floor(next() * 60);
    for (let i = 0; i < length && !chess.isGameOver(); i++) {
      const moves = chess.moves({ verbose: true });
      const captures = moves.filter((m) => m.captured || m.promotion);
      const pool =
        source === "captures" && captures.length && next() < 0.5
          ? captures
          : moves;
      const move = pool[Math.floor(next() * pool.length)];
      chess.move(move);
      if (i >= 6) consider(fenAt(chess), chess.history().length, move);
      if (performance.now() >= deadline) break;
    }
  }
}

async function fromLichess(deadline: number) {
  const lines = createInterface({ input: createReadStream(extra) });
  let games = 0;
  for await (const line of lines) {
    if (performance.now() >= deadline) break;
    if (line.startsWith("[Site ")) currentSite = line.slice(7, -2);
    if (!line.startsWith("1.")) continue;
    const chess = new Chess();
    try {
      chess.loadPgn(line);
    } catch {
      continue;
    }
    games++;
    stats.games = games;
    const moves = chess.history({ verbose: true });
    const replay = new Chess();
    moves.forEach((move, index) => {
      replay.move(move);
      if (index < 6 || index === moves.length - 1) return;
      const forcing = (move.captured || move.promotion) && replay.inCheck();
      if (source === "lichess" || forcing)
        consider(fenAt(replay), index + 1, move);
    });
  }
  console.log(`games read: ${games}`);
}

async function main() {
  const started = performance.now();
  const deadline = started + budgetMs;
  if (source === "random" || source === "captures") fromRandomPlay(deadline);
  else if (source === "lichess" || source === "lichess-forcing")
    await fromLichess(deadline);
  else throw new Error(usage);
  stats.ms = performance.now() - started;
  const minutes = stats.ms / 60000;
  const nonTrivial = kept.filter((k) => !k.trivial).length;
  console.log(
    JSON.stringify(
      {
        source,
        seconds: Math.round(stats.ms / 1000),
        games: stats.games,
        keptPer1000Games: stats.games
          ? Number(((stats.kept * 1000) / stats.games).toFixed(2))
          : undefined,
        tried: stats.tried,
        kept: stats.kept,
        triedPerMin: Math.round(stats.tried / minutes),
        keptPerMin: Math.round(stats.kept / minutes),
        trivial: stats.kept - nonTrivial,
        nonTrivial,
        histogram,
      },
      null,
      1,
    ),
  );
  writeFileSync(out, JSON.stringify(kept));
}

main();
