import { Chess } from "chess.js";
import { retroKey } from "../../src/puzzles/reverse-chess/engine";
import { CLASSICS } from "../../src/puzzles/reverse-chess/fixtures/deep-retro-classics";
import { gameEndsAt } from "../../src/puzzles/reverse-chess/fixtures/replay";

/**
 * T336. Fills in a game to a published problem from a plan written by hand.
 *   tsx scripts/dev/deep-retro-plan.ts <number>
 * Units are named by the square they began on. Each step says which units must stand where and which others may move
 * meanwhile; a breadth-first search finds the moves.
 * `"g1@h8 | g8"`: bring the knight of g1 to h8, taking what is there, while the knight of g8 fills Black's turns.
 * A capture is allowed only on a square a step names, never of a unit it moves. `"b2@a8q"` promotes to a queen
 * there, and `"h1@-"` has the rook of h1 taken.
 */
type Units = Record<string, string>;
type Node = { fen: string; units: Units; up?: Node; lan?: string };

function fill(from: Node, step: string, limit: number): Node | null {
  const [wants, helpers = ""] = step.split("|").map((part) => part.trim());
  const goals = wants.split(" ").map((want) => want.split("@"));
  const movers = [...goals.map(([unit]) => unit), ...helpers.split(" ").filter(Boolean)];
  const takes = goals.map(([, square]) => square.slice(0, 2));
  const gone = goals.filter(([, square]) => square === "-").map(([unit]) => unit);
  const done = ({ units }: Node) => goals.every(([unit, square]) => square === "-" ? !units[unit] : units[unit] === square.slice(0, 2));
  const open: Node[] = [{ fen: from.fen, units: from.units }];
  const seen = new Set<string>();
  for (let head = 0; head < open.length && head < limit; head += 1) {
    const node = open[head];
    for (const move of new Chess(node.fen).moves({ verbose: true })) {
      const unit = movers.find((name) => node.units[name] === move.from);
      if (!unit || move.isKingsideCastle() || move.isQueensideCastle()) continue;
      const taken = Object.keys(node.units).find((name) => node.units[name] === move.to);
      if (taken && !gone.includes(taken) && (movers.includes(taken) || !takes.includes(move.to))) continue;
      const wanted = goals.find(([name]) => name === unit)?.[1][2];
      if (move.promotion && move.promotion !== wanted) continue;
      const units = { ...node.units, [unit]: move.to };
      if (taken) delete units[taken];
      const key = move.after.split(" ").slice(0, 2).join(" ");
      if (seen.has(key)) continue;
      seen.add(key);
      const next = { fen: move.after, units, up: node, lan: move.lan };
      if (done(next)) return next;
      open.push(next);
    }
  }
  return null;
}

/** The game a plan gives, as UCI. Throws at the first step that cannot be filled in. */
function playPlan(steps: readonly string[], limit = 40_000) {
  const start = new Chess();
  const units: Units = {};
  for (const row of start.board()) for (const unit of row) if (unit) units[unit.square] = unit.square;
  let node: Node = { fen: start.fen(), units };
  const game: string[] = [];
  for (const [index, step] of steps.entries()) {
    const end = fill(node, step, limit);
    if (!end) throw new Error(`Step ${index} "${step}" not reached from ${node.fen}\n${new Chess(node.fen).ascii()}`);
    const line: string[] = [];
    for (let at = end; at.up; at = at.up) line.unshift(at.lan!);
    game.push(...line);
    node = { fen: end.fen, units: end.units };
  }
  return { fen: node.fen, moves: game };
}

const PLANS: Record<number, string[]> = {
  130: [
    "g1@h8 | g8",
    "b1@b6 | g8",
    "b1@c8 | g8",
    "b1@b6 | g8",
    "a7@b6 | g1",
    "g1@c5 | g8",
    "b7@b7 a7@c5 | a1",
    "e2@e3 | b8",
    "d1@d6 | b8",
    "c7@d6 | a1",
    "b8@c6 | a1",
    "d8@a5 | a1",
    "d8@h5 | a1",
    "a8@a6 | h1",
    "e8@c7 | h1",
    "e8@f5 | h1 a8 d8",
    "a8@h3 | h1",
    "d2@d3 | g8",
    "c1@a5 | g8 d8",
    "c1@a7 | g8",
    "e1@b5 | d8 g8",
    "e1@e8 | d8 g8 c1 b8",
    "b8@c8 | c1",
    "d8@h2 | c1 h1",
    "d8@g2 | c1 h1",
    "d8@f1 | c1 h1",
    "d8@f2 | c1 h1",
    "d8@e3 | c1 h1",
    "d8@d3 | c1 h1",
    "d8@c2 | c1 h1",
    "d8@b2 | c1 h1",
    "d8@a1 | c1 h1",
    "e8@b6 | c1 h1",
    "d8@a8 | c1 h1",
    "c1@a7 e8@c7 | h1 g8",
    "a8@c6 | h1",
    "b7@b6 | h1",
    "d8@b8 | h1",
    "g8@a5 h1@-",
    "g8@b7 a2@a5",
    "g8@b7 d8@b8 a2@a6",
    "a2@b7",
    "d8@a8",
    "a2@a8q",
  ],
  135: [
    "g1@c8 | g8",
    "g1@b6 | g8",
    "g1@f8 | g8",
    "g1@b3 | g8",
    "h7@h6 | b1 g8",
    "g8@d5 | b1",
    "e8@h5 | b1",
    "d8@h3 | b1",
    "e8@c8 | b1",
    "b8@a6 | b1",
    "a8@b8 | b1",
    "b8@b6 | b1",
    "b8@a8 | b1",
    "g1@c5 | g8",
    "g1@a4 | g8",
    "g1@b6 | g8",
    "a7@b6 | b1",
    "b1@d8 | d8",
    "g2@g5 | d8",
    "g8@f6 | a1",
    "h8@h7 | a1",
    "g2@g6 | d8",
    "g2@h7 | d8",
    "g2@h8r | d8",
    "g2@f8 | d8",
    "g8@g8 | a1",
    "f7@f6 | a1",
    "f2@f3 | d8",
    "e1@g3 | d8",
    "d8@a5 | e1",
    "e1@g6 | d8",
    "e1@e8 | d8",
    "b1@e6 | d8",
    "a2@a7 | d8",
    "a2@b8b | d8",
    "a2@a7 | d8",
    "d8@h2 | a2",
    "d8@h1 | a2",
    "d8@f1 | a2",
    "d8@f3 | a2",
    "d8@e2 | a2",
    "d8@d2 | a2",
    "d8@d1 | a2",
    "d8@c1 | a2",
    "d8@c2 | a2",
    "d8@b2 | a2",
    "d8@a1 | a2",
    "b1@- | d8 a2",
    "d8@f7 a2@a7",
    "e1@f7",
  ],
};

const [number] = process.argv.slice(2);
const { fen, published } = CLASSICS.find(({ no }) => String(no) === number)!;
const { moves } = playPlan(PLANS[Number(number)]);
const last = retroKey(gameEndsAt(moves, fen).last);
console.log(JSON.stringify({ number, plies: moves.length, last, published, moves: moves.join(" ") }));
