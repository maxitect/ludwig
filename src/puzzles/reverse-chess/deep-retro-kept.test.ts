import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { budget, certify } from "./deep-retro";
import { enumerateRetro, retroKey } from "./engine";
import kept from "./fixtures/deep-retro-kept.json";
import { retroOf } from "./fixtures/replay";

/** The twenty positions written up in `docs/research/deep-retro.md`. */
describe("positions only the deep rules settle", () => {
  it("are twenty", () => {
    expect(kept).toHaveLength(20);
  });

  it.each(kept)("$fen", ({ fen, moves, survivor }) => {
    const chess = new Chess();
    const played = moves.split(" ").map((lan) =>
      chess.move({
        from: lan.slice(0, 2),
        to: lan.slice(2, 4),
        promotion: lan[4],
      }),
    );
    expect(chess.fen().split(" ").slice(0, 4)).toEqual(
      fen.split(" ").slice(0, 4),
    );
    expect(retroKey(retroOf(played.at(-1)!))).toBe(survivor);

    expect(enumerateRetro(fen).length).toBeGreaterThan(1);
    expect(
      certify(fen, 3, budget(20_000)).survivors.map(({ retro }) =>
        retroKey(retro),
      ),
    ).toEqual([survivor]);
  });
});
