import { Chess } from "chess.js";
import { describe, expect, it, vi } from "vitest";
import { content as lookAhead, meta } from "./fixtures/content/reverse-chess/dev-two-knights";
import found from "./fixtures/deep-retro-found.json";
import kept from "./fixtures/deep-retro-kept.json";
import { content as pawnPush } from "./fixtures/dev-pawn-push";
import * as deepRetro from "./deep-retro";
import { retroOf } from "./engine";
import { contentSchema, type ContentFile } from "./schema";
import { verifyGame, verifyReverseChess } from "./verify";

vi.mock("./deep-retro", { spy: true });

const NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen" } as const;

const STEPS = ["Count what has been taken.", "Only one capture could have happened."];

/** A content file for the last move of a replayed game, which the current rules leave open. */
function lastMoveOf(moves: string[]): { file: ContentFile; workings: string } {
  const chess = new Chess();
  const played = moves.map((move) => chess.move(move));
  const last = retroOf(played[played.length - 1]);
  return {
    workings: moves.join(" "),
    file: {
      mode: "last_move",
      fen: chess.fen(),
      solutionPlies: [
        {
          fromFile: last.from[0] as "a",
          fromRank: Number(last.from[1]),
          toFile: last.to[0] as "a",
          toRank: Number(last.to[1]),
          uncapture: last.uncapture ? NAMES[last.uncapture as keyof typeof NAMES] : null,
          unpromote: last.unpromote ?? false,
          special: last.special ?? "none",
        },
      ],
      proofSteps: STEPS,
    },
  };
}

const keptPosition = lastMoveOf(kept[0].moves.split(" "));
const composedPosition = lastMoveOf(
  found.find(({ name }) => name === "original 1")!.moves.split(" "),
);
const lookAheadPosition = { file: lookAhead as ContentFile, workings: meta.workings };

const verify = (file: ContentFile, workings?: string) =>
  verifyReverseChess(contentSchema.parse(file), { workings });

describe.each([
  ["a kept position", keptPosition],
  ["a look-ahead position", lookAheadPosition],
  ["a composed position", composedPosition],
])("%s", (_, { file, workings }) => {
  const moves = workings.replace(/\d+\.+/g, " ").split(/\s+/).filter(Boolean);

  it("passes with its game and proof steps", () => {
    expect(() => verify(file, workings)).not.toThrow();
  });

  it("fails with no game", () => {
    expect(() => verify(file)).toThrow("meta.workings must give the game");
  });

  it("fails with a game that ends elsewhere", () => {
    expect(() => verify(file, moves.slice(0, -2).join(" "))).toThrow(
      "does not replay to the position",
    );
  });

  it("fails with a game that has an illegal move", () => {
    expect(() => verify(file, "e2e4 e2e4")).toThrow("move 2 (e2e4) is not legal");
  });

  it("fails with no proof steps, or only one", () => {
    expect(() => verify({ ...file, proofSteps: undefined }, workings)).toThrow(
      "at least 2 proofSteps",
    );
    expect(() => verify({ ...file, proofSteps: STEPS.slice(1) }, workings)).toThrow(
      "at least 2 proofSteps",
    );
  });

  it("fails with a different authored move", () => {
    const [ply] = file.solutionPlies;
    const other = { ...ply, uncapture: ply.uncapture === "queen" ? null : ("queen" as const) };
    expect(() => verify({ ...file, solutionPlies: [other] }, workings)).toThrow(
      "does not match unique survivor",
    );
  });
});

it("refuses a game whose last move is not the answer", () => {
  const { file, workings } = keptPosition;
  expect(() =>
    verifyGame(file.fen, { from: "a2", to: "a3" }, workings),
  ).toThrow("is not the answer");
});

it("fails a position that the whole-history rules leave with two last moves", () => {
  const { file, workings } = lastMoveOf("d4 e6 Nc3 f5 Bf4 Bb4 e3 Bxc3+".split(" "));
  expect(() => verify(file, workings)).toThrow("the whole-history rules leave 2 (");
});

it("fails a position whose search runs out of budget, even with one last move left", () => {
  const { file, workings } = lookAheadPosition;
  const full = deepRetro.certify(file.fen, 2);
  expect(full).toMatchObject({ cutShort: false, survivors: [expect.anything()] });
  vi.mocked(deepRetro.certify).mockReturnValueOnce({ ...full, cutShort: true });
  expect(() => verify(file, workings)).toThrow("ran out of budget");
});

it("refuses proof steps on a puzzle that looking one move back settles", () => {
  expect(() => verify(pawnPush as ContentFile)).not.toThrow();
  expect(() => verify({ ...pawnPush, proofSteps: STEPS } as ContentFile)).toThrow(
    "proofSteps are only for",
  );
});
