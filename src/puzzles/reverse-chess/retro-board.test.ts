import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { enumerateRetro, retroKey } from "./engine";
import kept from "./fixtures/deep-retro-kept.json";
import { sampledGames } from "./fixtures/games";
import { asRetro, retroOf } from "./fixtures/replay";
import { fromFen, placementOf, retroSteps, toFen } from "./retro-board";

describe("the compact retro generator", () => {
  it.each(kept)("gives the engine's last moves for $fen", ({ fen }) => {
    const compact = retroSteps(fromFen(fen)).map(({ move }) => retroKey(asRetro(move)));
    expect(compact.sort()).toEqual(enumerateRetro(fen).map(retroKey).sort());
  });

  it("keeps the rights a FEN claims", () => {
    const fen = "r3k2r/8/8/8/8/8/8/4K2R w Kq - 0 1";
    expect(toFen(fromFen(fen))).toBe(fen);
  });

  it("takes back the move played at every ply of the sampled games", () => {
    const games = sampledGames();
    const missed: string[] = [];
    let plies = 0;
    for (const game of games) {
      const chess = new Chess();
      for (const lan of game) {
        const before = chess.fen();
        const move = chess.move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] });
        plies += 1;
        const played = retroKey(retroOf(move));
        const found = retroSteps(fromFen(chess.fen())).some(
          (step) =>
            retroKey(asRetro(step.move)) === played &&
            placementOf(step.prior.cells) === before.split(" ")[0],
        );
        if (!found) missed.push(`${before} ${lan}`);
      }
    }
    expect(plies).toBeGreaterThan(12_000);
    expect(missed.slice(0, 5)).toEqual([]);
  }, 120_000);
});
