// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { TrailStartButton } from "./trail-start-button";
import type { TrailSlot } from "./trail-step-states";

// The progress reader loads these on demand, which can outlast a query's wait on a busy machine.
await Promise.all([
  import("@/lib/forms/local-progress"),
  import("@/puzzles/attempt-schemas"),
]);

afterEach(cleanup);
beforeEach(() => localStorage.clear());

const slots: TrailSlot[] = [1, 2, 3, 4, 5, 6, 7].map((position) => {
  const postmark = `${19 + position} December`;
  return position <= 3
    ? {
        position,
        postmark,
        released: true,
        id: `id-${position}`,
        title: `Title ${position}`,
        href: `/puzzles/acrostic/step-${position}`,
        leadIn: null,
      }
    : { position, postmark, released: false, opens: postmark };
});

const CAUGHT_UP = "The fourth clue opens on 23 December";

const solveLocally = (...positions: number[]) => {
  for (const position of positions) {
    localStorage.setItem(
      `ludwig:progress:id-${position}`,
      JSON.stringify({ typeKey: "scene-difference", state: { found: [] }, startedAt: 1, completedAt: 2, durationMs: 1 }),
    );
  }
};

describe("TrailStartButton", () => {
  it("shows an account that has solved every open clue when the next opens, with nothing to press", () => {
    render(<TrailStartButton slots={slots} serverSolved={["id-1", "id-2", "id-3"]} />);
    expect(screen.getByText(CAUGHT_UP)).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("rewords the new visitor's button from this browser's progress when signed out", async () => {
    solveLocally(1, 2, 3);
    render(<TrailStartButton slots={slots} serverSolved={null} />);
    expect(screen.getByRole("link", { name: "Play the first clue" })).toBeTruthy();
    expect(await screen.findByText(CAUGHT_UP)).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("plays the clue a signed-out player skipped", async () => {
    solveLocally(1, 3);
    render(<TrailStartButton slots={slots} serverSolved={null} />);
    const link = await screen.findByRole("link", { name: "Play the second clue" });
    expect(link.getAttribute("href")).toBe("/puzzles/acrostic/step-2");
  });
});
