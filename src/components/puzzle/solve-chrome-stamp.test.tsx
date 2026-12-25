// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { lazy, type ComponentType } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SolverProps } from "@/puzzles/solver-types";

vi.mock("@/lib/actions/feedback", () => ({
  setPuzzleRating: vi.fn(),
  submitFeedback: vi.fn(),
}));
vi.mock("@/lib/actions/puzzles", () => ({
  checkAnswer: vi.fn(),
  clearState: vi.fn(),
  revealCell: vi.fn(),
  revealEpilogue: vi.fn().mockResolvedValue(null),
  getShareFacts: vi.fn().mockResolvedValue(null),
  saveState: vi.fn(),
}));
vi.mock("@/puzzles/solvers", () => ({
  getSolver: () =>
    function Solver({ registerCheck }: SolverProps) {
      registerCheck(() => ({ answer: "x" }));
      return <div role="group" aria-label="Board" />;
    },
  ownsSlotControls: new Set(),
  ownsTouchControls: new Set(),
  ownsCheckButton: new Set(),
}));
// In the app router `next/dynamic` is `React.lazy` with no boundary of its own.
vi.mock("next/dynamic", () => ({
  default: (load: () => Promise<ComponentType>) =>
    lazy(async () => ({ default: await load() })),
}));
vi.mock("@/components/brand/solved-stamp", () => new Promise(() => {}));

const { SolveChrome } = await import("./solve-chrome");

afterEach(cleanup);

describe("SolveChrome solved stamp chunk", () => {
  it("keeps the board and the solved footer on screen while the stamp chunk is still loading", () => {
    render(
      <SolveChrome
        puzzleId="00000000-0000-0000-0000-000000000001"
        typeKey="anagram"
        slug="test"
        typeName="Anagram"
        typeNames={{ anagram: "Anagram" }}
        category="Word"
        title="Test"
        difficulty={1}
        payload={{}}
        initialState={{ answer: "x" }}
        savedAt={1}
        completion={{ durationMs: 1000 }}
        signedIn
        signInHref="/sign-in"
        nextHref={null}
        caseFile={null}
        share={{ to: "/puzzles/anagram/test", dailyDate: null }}
      />,
    );
    expect(screen.getByRole("group", { name: "Board" })).toBeTruthy();
    expect(screen.getByTestId("solved-footer")).toBeTruthy();
    expect(screen.queryByTestId("solved-stamp")).toBeNull();
  });
});
