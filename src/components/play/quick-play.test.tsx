// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PICK_TIMEOUT_MS, QUICK_PLAY_MAX_IDS } from "@/config/quick-play";
import { QuickPlay } from "./quick-play";

const { pickPuzzle } = vi.hoisted(() => ({ pickPuzzle: vi.fn() }));

const UUID = /^[0-9a-f-]{36}$/;
const entry = (completedAt?: number) =>
  JSON.stringify({ typeKey: "sudoku", startedAt: Date.now(), completedAt });

vi.mock("@/lib/actions/quick-play", () => ({ pickPuzzle }));
const router = { replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  pickPuzzle.mockReset();
});

describe("QuickPlay", () => {
  it("names a finished kind and links to the other kinds and the Collection", async () => {
    pickPuzzle.mockResolvedValue({ status: "finished" });
    render(<QuickPlay kind="crossword" label="Crossword" />);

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
    render(<QuickPlay kind="crossword" label="Crossword" />);

    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Browse crossword puzzles" }).getAttribute("href"),
    ).toBe("/puzzles/crossword");
  });

  it("fails visibly when no pick arrives in time, and picks again on Try again", async () => {
    vi.useFakeTimers();
    pickPuzzle.mockReturnValueOnce(new Promise(() => {}));
    render(<QuickPlay kind="gears" label="Gears" />);
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();

    await act(() => vi.advanceTimersByTimeAsync(PICK_TIMEOUT_MS));
    vi.useRealTimers();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Browse gears puzzles" }).getAttribute("href"),
    ).toBe("/puzzles/gears");

    pickPuzzle.mockResolvedValue({ status: "finished" });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText(/solved every gears/i)).toBeTruthy();
    expect(pickPuzzle).toHaveBeenCalledTimes(2);
  });

  it("says every puzzle is solved, without kind links, when any puzzle is finished", async () => {
    pickPuzzle.mockResolvedValue({ status: "finished" });
    render(<QuickPlay label="Any puzzle" />);

    expect(
      await screen.findByText("You have solved every puzzle there is."),
    ).toBeTruthy();
    expect(
      screen.getAllByRole("link").map((link) => link.getAttribute("href")),
    ).toEqual(["/puzzles"]);
  });

  it("sends only puzzle ids, within the action's limits, however much the browser holds", async () => {
    pickPuzzle.mockResolvedValue({ status: "finished" });
    for (let i = 0; i < QUICK_PLAY_MAX_IDS + 1; i++) {
      localStorage.setItem(`ludwig:progress:${crypto.randomUUID()}`, entry(i + 1));
      localStorage.setItem(`ludwig:progress:${crypto.randomUUID()}`, entry());
    }
    localStorage.setItem("ludwig:progress:not-a-puzzle-id", entry(1));
    sessionStorage.setItem(
      "ludwig:quick-play:offered",
      JSON.stringify(
        Array.from({ length: QUICK_PLAY_MAX_IDS + 1 }, () => crypto.randomUUID()),
      ),
    );
    render(<QuickPlay kind="sudoku" label="Sudoku" />);

    await screen.findByText(/solved every sudoku/i);
    const sent = pickPuzzle.mock.calls[0][0];
    for (const list of [sent.solvedIds, sent.resumeIds, sent.offeredIds]) {
      expect(list).toHaveLength(QUICK_PLAY_MAX_IDS);
      expect(list.every((id: string) => UUID.test(id))).toBe(true);
    }
  });
});
