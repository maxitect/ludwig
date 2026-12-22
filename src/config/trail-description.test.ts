import { describe, expect, it } from "vitest";
import { SNOWED_IN_DESCRIPTION } from "./trail";

describe("the trail's search description", () => {
  it("says what it is, and that it is free and playable, in the first hundred characters", () => {
    expect(SNOWED_IN_DESCRIPTION.slice(0, 100)).toContain(
      "A free Christmas mystery in seven puzzles for fans of Ludwig, playable now.",
    );
  });
});
