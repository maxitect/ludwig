import { describe, expect, it } from "vitest";
import { enumerateRetro } from "./engine";
import { generatedPositions } from "./fixtures/generated-spike";
import { contentSchema } from "./schema";
import { verifyReverseChess } from "./verify";

const toContent = ({ fen, ply }: (typeof generatedPositions)[number]) =>
  contentSchema.parse({ mode: "last_move", fen, solutionPlies: [ply] });

describe("T212 generated Mode A positions", () => {
  it("lists twenty distinct positions", () => {
    expect(generatedPositions).toHaveLength(20);
    expect(new Set(generatedPositions.map((p) => p.fen)).size).toBe(20);
  });

  it.each(generatedPositions.map((p) => [p.san, p] as const))(
    "has exactly one last move, %s, by the verifier",
    (_san, position) => {
      expect(enumerateRetro(position.fen)).toHaveLength(1);
      expect(() => verifyReverseChess(toContent(position))).not.toThrow();
    },
  );
});
