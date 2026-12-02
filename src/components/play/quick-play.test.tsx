// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuickPlay } from "./quick-play";

const { pickPuzzle } = vi.hoisted(() => ({ pickPuzzle: vi.fn() }));

vi.mock("@/lib/actions/quick-play", () => ({ pickPuzzle }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

afterEach(() => {
  cleanup();
  pickPuzzle.mockReset();
});

describe("QuickPlay", () => {
  it("names a finished kind and links to the other kinds and the Collection", async () => {
    pickPuzzle.mockResolvedValue({ status: "finished" });
    render(<QuickPlay kind="crossword" />);

    expect(await screen.findByText(/solved every crossword/i)).toBeTruthy();
    const hrefs = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(
      expect.arrayContaining([
        "/play/sudoku",
        "/play/word-games",
        "/play/chess",
        "/play/gears",
        "/puzzles",
      ]),
    );
    expect(hrefs).not.toContain("/play/crossword");
  });

  it("shows a retry and the Collection link when the action fails", async () => {
    pickPuzzle.mockRejectedValue(new Error("boom"));
    render(<QuickPlay kind="crossword" />);

    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Back to the Collection" }).getAttribute("href"),
    ).toBe("/puzzles");
  });
});
