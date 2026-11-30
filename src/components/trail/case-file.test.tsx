// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TrailStepList } from "./trail-step-list";
import type { TrailSlot } from "./trail-step-states";

afterEach(cleanup);

const slots: TrailSlot[] = [1, 2, 3, 4, 5, 6, 7].map((position) => ({
  position,
  released: true,
  id: `id-${position}`,
  title: `Title ${position}`,
  href: `/puzzles/acrostic/step-${position}`,
  leadIn: null,
}));

const facts = Object.fromEntries(
  [1, 2, 3, 4, 5, 6].map((n) => [`id-${n}`, `Fact ${n}.`]),
);

const CLOSING = "Case closed.";

const renderList = (solved: number[]) =>
  render(
    <TrailStepList
      slots={slots}
      serverSolved={solved.map((n) => `id-${n}`)}
      facts={facts}
      closing={CLOSING}
    />,
  );

const shown = () =>
  [...document.querySelectorAll("[data-fact]")].map((li) => li.textContent);

describe("the case file", () => {
  it("shows nothing at all while no step is solved", () => {
    renderList([]);
    expect(screen.queryByTestId("case-file")).toBeNull();
    expect(screen.queryByText("The case file")).toBeNull();
  });

  it("shows exactly the facts of the solved steps, in step order", () => {
    renderList([3, 1, 2]);
    expect(shown()).toEqual([
      "1Step 1: Fact 1.",
      "2Step 2: Fact 2.",
      "3Step 3: Fact 3.",
    ]);
    expect(screen.queryByText("Fact 4.")).toBeNull();
    expect(screen.queryByTestId("case-closed")).toBeNull();
  });

  it("shows no blank line for a step that is not solved", () => {
    renderList([2]);
    expect(shown()).toEqual(["2Step 2: Fact 2."]);
  });

  it("shows all six facts and the finished state once step 7 is solved", () => {
    renderList([1, 2, 3, 4, 5, 6, 7]);
    expect(shown()).toHaveLength(6);
    expect(screen.getByTestId("case-closed").textContent).toContain(CLOSING);
    expect(screen.getByTestId("case-stamp").textContent).toBe("Solved.");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("does not show the finished state while step 7 is unsolved", () => {
    renderList([1, 2, 3, 4, 5, 6]);
    expect(screen.queryByTestId("case-closed")).toBeNull();
    expect(screen.queryByText(CLOSING)).toBeNull();
  });
});
