import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { gameBatches } from "./fixtures/games";
import { CLASSICS } from "./fixtures/deep-retro-classics";
import { retroKey } from "./engine";
import { certify, budget } from "./deep-retro";
import { retroOf } from "./fixtures/replay";
import { certifyWithCages, choices, lockedCage, passesFor, roomOn, thinnedSteps, type Thinned } from "./locked-cage";
import { fromFen } from "./retro-board";

const classic = (no: number) => CLASSICS.find((problem) => problem.no === no)!;
const survivors = (no: number) =>
  certifyWithCages(classic(no).fen, 2, undefined, 1_000).survivors.map(({ retro }) => retroKey(retro));

const HOME = fromFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - -").cells;

describe("the locked-cage rule", () => {
  it("leaves only the published move of number 128", () => {
    expect(certify(classic(128).fen, 2, budget(20_000)).survivors).toHaveLength(2);
    expect(survivors(128)).toEqual([classic(128).published]);
  });

  it("removes one wrong candidate of number 131", () => {
    expect(survivors(131)).toHaveLength(2);
    expect(survivors(131)).toContain(classic(131).published);
  });

  it("rejects a bishop that can never have left the back rank", () => {
    // White's bishop on a1 is walled in by a pawn that has not moved, and no bishop starts there.
    expect(lockedCage("4k3/8/8/8/8/8/1P6/B3K3 w - - 0 1").locked).toBe(true);
  });

  it("keeps the same bishop once the pawn has moved", () => {
    expect(lockedCage("4k3/8/8/8/8/1P6/8/B3K3 w - - 0 1").locked).toBe(false);
  });

  it("rejects a king that home pawns keep out of the camp it stands in", () => {
    // Composed candidate C: a7, c7, d7, f7 and g7 have never moved, and b7xa6 closed the only gap.
    expect(lockedCage("2kRKb2/pRpp1pp1/pR2p3/8/8/8/8/8 b - - 0 1").locked).toBe(true);
  });

  it("does not castle a king back while the other is in check from a pawn that never moved", () => {
    const { cells, turn } = fromFen("2k5/pppp1pp1/4pK2/8/8/8/8/8 w - - 0 1");
    const steps = thinnedSteps({ cells, turn, frozen: 0, taken: [0, 0] }, [12, 7], [true, true]);
    expect(steps.some(({ cells: prior }) => prior[60])).toBe(false);
  });

  /**
   * The invariant the rule rests on, checked directly: walking back along a real game, what happens to any kept
   * units is a step of the thinned board, and the walk ends with all of them at home.
   */
  it.each(gameBatches())("can follow the real take-backs at every ply, games from $from", ({ from, games }) => {
    const broken: string[] = [];
    let steps = 0;
    for (const [offset, game] of games.entries()) {
      const index = from + offset;
      const chess = new Chess();
      const moves = game.map((lan) =>
        chess.move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] }),
      );
      const root = fromFen(chess.fen());
      const options = choices(root.cells);
      const cells = options[index % options.length];
      const room = roomOn(root.cells);
      const passes = passesFor(root.cells, cells, room);
      let node: Thinned = { cells, turn: root.turn, frozen: 0, taken: [0, 0] };
      for (const move of moves.toReversed()) {
        steps += 1;
        const before = fromFen(move.before).cells;
        const next = thinnedSteps(node, room, passes).find((prior) =>
          follows(node.cells, prior.cells, before, retroKey(retroOf(move))),
        );
        if (!next) {
          broken.push(`${move.before} ${move.lan}`);
          break;
        }
        node = next;
      }
      expect(node.cells.every((piece, square) => !piece || piece === HOME[square])).toBe(true);
    }
    expect(steps).toBeGreaterThan(15_000);
    expect(broken.slice(0, 5)).toEqual([]);
  }, 120_000);

  it.each(gameBatches())("accepts a true position of every fourth game, games from $from", ({ from, games }) => {
    const rejected: string[] = [];
    let tried = 0;
    for (const [offset, game] of games.entries()) {
      if (offset % 4) continue;
      // A different depth into each game, so that openings, middles and ends are all met.
      const stop = ((from + offset) * 7) % game.length;
      const chess = new Chess();
      for (const lan of game.slice(0, stop + 1)) {
        chess.move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] });
      }
      tried += 1;
      if (lockedCage(chess.fen(), 300).locked) rejected.push(chess.fen());
    }
    expect(tried).toBeGreaterThan(60);
    expect(rejected).toEqual([]);
  }, 120_000);
});

/**
 * Whether `prior` is what the real take-back leaves of the kept units: the units that moved go back, whatever was
 * uncaptured is left out, and a move of a unit not kept changes nothing.
 */
function follows(
  now: Uint8Array,
  prior: Uint8Array,
  before: Uint8Array,
  played: string,
) {
  const [from, to] = played.split(":").map((name) => name.charCodeAt(0) - 97 + 8 * (Number(name[1]) - 1));
  const expected = now.slice();
  if (now[to]) {
    expected[to] = 0;
    expected[from] = before[from];
  }
  if (played.endsWith("castle")) {
    const kingside = to % 8 === 6;
    const rookNow = kingside ? from + 1 : from - 1;
    const rookHome = kingside ? from + 3 : from - 4;
    if (now[rookNow]) {
      expected[rookNow] = 0;
      expected[rookHome] = before[rookHome];
    }
  }
  return prior.every((piece, square) => piece === expected[square]);
}
