import { createReadStream, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Chess, type Move } from "chess.js";
import {
  enumerateRetro,
  retroKey,
  type Retro,
} from "../../src/puzzles/reverse-chess/engine";

/**
 * T216. Reads a Lichess PGN export (CC0) and writes a candidate sheet of Mode A positions, one JSON object per line:
 * captures and promotions that give check, with exactly one retro survivor, after the structure filters.
 *   tsx scripts/dev/curate-reverse-chess.ts <games.pgn> <max-games> <sheet.jsonl> [cap-per-idea]
 */

const MIN_PIECES = 12;
const OPENING_PLIES = 25;
const MIN_BASE_SECONDS = 180;

type Candidate = {
  fen: string;
  answer: string;
  motif: string;
  idea: string;
  ply: number;
  pieces: number;
  site: string;
  opening: string;
};

const [pgn, maxGames, out, capArg] = process.argv.slice(2);
if (!pgn || !(Number(maxGames) > 0) || !out) {
  throw new Error(
    "usage: tsx scripts/dev/curate-reverse-chess.ts <games.pgn> <max-games> <sheet.jsonl> [cap-per-idea]",
  );
}
const cap = Number(capArg ?? 6);

const toRetro = (move: Move): Retro => ({
  from: move.from,
  to: move.to,
  ...(move.captured && !move.isEnPassant() && { uncapture: move.captured }),
  ...(move.promotion && { unpromote: true }),
  ...(move.isEnPassant() && { special: "en_passant" as const }),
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
  let count = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (
        cell?.color === parts[1] &&
        chess.moves({ square: cell.square }).length
      )
        count++;
    }
  }
  return count;
}

/** Piece that moved, what it took or became, and whether the check is double or discovered. */
function describe(fen: string, last: Move) {
  const chess = new Chess(fen);
  const king = chess
    .board()
    .flat()
    .find((cell) => cell?.type === "k" && cell.color === chess.turn());
  const checkers = king ? chess.attackers(king.square, last.color) : [];
  const kinds = checkers
    .map((square) => chess.get(square)?.type ?? "?")
    .sort()
    .join("");
  const parts = [last.piece.toUpperCase()];
  if (last.isEnPassant()) parts.push("en passant");
  else if (last.captured) parts.push(`takes ${last.captured}`);
  if (last.promotion) parts.push(`promotes to ${last.promotion}`);
  if (checkers.length > 1)
    parts.push(
      checkers.includes(last.to) ? "double check" : "double discovered check",
    );
  else if (!checkers.includes(last.to)) parts.push("discovered check");
  else parts.push("check");
  return { motif: parts.join(" "), kinds };
}

const movesOf = (text: string) =>
  text
    .replace(/\{[^}]*\}/g, " ")
    .replace(/\d+\.(\.\.)?/g, " ")
    .replace(/\$\d+|[?!]+|1-0|0-1|1\/2-1\/2|\*/g, " ")
    .split(/\s+/)
    .filter(Boolean);

const stats = {
  games: 0,
  forcing: 0,
  fewPieces: 0,
  seenBefore: 0,
  notUnique: 0,
  unique: 0,
  trivial: 0,
  repeatStructure: 0,
  overCap: 0,
};
const structures = new Set<string>();
const perIdea = new Map<string, number>();
const seenFens = new Set<string>();
const sheet: Candidate[] = [];

function consider(
  fen: string,
  ply: number,
  last: Move,
  sans: string[],
  site: string,
) {
  stats.forcing++;
  const pieces = fen.split(" ")[0].replace(/[^a-zA-Z]/g, "").length;
  if (pieces < MIN_PIECES) return void stats.fewPieces++;
  const key = fen.split(" ").slice(0, 4).join(" ");
  if (seenFens.has(key)) return void stats.seenBefore++;
  seenFens.add(key);
  const survivors = enumerateRetro(fen);
  if (survivors.length !== 1) return void stats.notUnique++;
  if (retroKey(survivors[0]) !== retroKey(toRetro(last))) {
    throw new Error(`unique survivor is not the played move: ${fen}`);
  }
  stats.unique++;
  if (fen.split(" ")[3] !== "-" || mobilePieces(fen) <= 1)
    return void stats.trivial++;
  const { motif, kinds } = describe(fen, last);
  const opening = sans.slice(0, OPENING_PLIES).join(" ");
  const structure = [motif, kinds, opening].join("|");
  if (structures.has(structure)) return void stats.repeatStructure++;
  structures.add(structure);
  const idea = `${motif}|${pieces >= 25 ? "open" : pieces >= 17 ? "mid" : "end"}`;
  if ((perIdea.get(idea) ?? 0) >= cap) return void stats.overCap++;
  perIdea.set(idea, (perIdea.get(idea) ?? 0) + 1);
  sheet.push({
    fen,
    answer: last.san,
    motif,
    idea,
    ply,
    pieces,
    site,
    opening,
  });
}

/** One JSON object per line, so the sheet can be read and cut line by line. */
const writeSheet = () =>
  writeFileSync(
    out,
    sheet.map((candidate) => JSON.stringify(candidate)).join("\n") + "\n",
  );

async function main() {
  const started = performance.now();
  let site = "";
  let skip = false;
  for await (const line of createInterface({ input: createReadStream(pgn) })) {
    if (stats.games >= Number(maxGames)) break;
    if (line.startsWith("[Site "))
      site = line.slice(7, -2).split("/").pop() ?? "";
    else if (line.startsWith("[TimeControl "))
      skip = Number(line.slice(14).split("+")[0]) < MIN_BASE_SECONDS;
    if (!line.startsWith("1.") || skip) continue;
    const chess = new Chess();
    const sans: string[] = [];
    const tokens = movesOf(line);
    stats.games++;
    if (stats.games % 20000 === 0) writeSheet();
    for (const [index, san] of tokens.entries()) {
      let move: Move;
      try {
        move = chess.move(san);
      } catch {
        break;
      }
      sans.push(move.san);
      if (index < 6 || index === tokens.length - 1) continue;
      if ((move.captured || move.promotion) && chess.inCheck()) {
        const parts = chess.fen().split(" ");
        parts[4] = "0";
        consider(parts.join(" "), index + 1, move, sans, site);
      }
    }
  }
  const minutes = (performance.now() - started) / 60000;
  console.log(
    JSON.stringify(
      {
        ...stats,
        kept: sheet.length,
        keptPer1000Games: Number(
          ((sheet.length * 1000) / stats.games).toFixed(2),
        ),
        keptPerCoreMinute: Number((sheet.length / minutes).toFixed(2)),
        minutes: Number(minutes.toFixed(1)),
      },
      null,
      1,
    ),
  );
  writeSheet();
}

main();
