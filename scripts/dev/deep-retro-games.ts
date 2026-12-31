import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { Chess } from "chess.js";

/**
 * T328. Reads a Lichess PGN export (CC0) and prints one game per line as space-separated UCI moves:
 * every `step`-th game of three minutes or more, up to `count`. No headers, so no names reach the output.
 *   tsx scripts/dev/deep-retro-games.ts <games.pgn> <count> <step> > <games.txt>
 */
const MIN_BASE_SECONDS = 180;

const movesOf = (text: string) =>
  text
    .replace(/\{[^}]*\}/g, " ")
    .replace(/\d+\.(\.\.)?/g, " ")
    .replace(/\$\d+|[?!]+|1-0|0-1|1\/2-1\/2|\*/g, " ")
    .split(/\s+/)
    .filter(Boolean);

async function main() {
  const [pgn, count, step] = process.argv.slice(2);
  if (!pgn || !(Number(count) > 0) || !(Number(step) > 0)) {
    throw new Error("usage: deep-retro-games.ts <games.pgn> <count> <step>");
  }
  let skip = false;
  let seen = 0;
  let written = 0;
  for await (const line of createInterface({ input: createReadStream(pgn) })) {
    if (written >= Number(count)) break;
    if (line.startsWith("[TimeControl ")) {
      skip = !(Number(line.slice(14).split("+")[0]) >= MIN_BASE_SECONDS);
    }
    if (!line.startsWith("1.") || skip) continue;
    if (seen++ % Number(step)) continue;
    const chess = new Chess();
    const moves: string[] = [];
    try {
      for (const san of movesOf(line)) moves.push(chess.move(san).lan);
    } catch {
      continue;
    }
    if (!moves.length) continue;
    process.stdout.write(`${moves.join(" ")}\n`);
    written++;
  }
}

main();
