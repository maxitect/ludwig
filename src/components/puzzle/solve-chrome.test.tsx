// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SolverProps } from "@/puzzles/solver-types";

const actions = vi.hoisted(() => ({
  checkAnswer: vi.fn(),
  clearState: vi.fn(),
  revealCell: vi.fn(),
  revealEpilogue: vi.fn(),
  getShareFacts: vi.fn(),
  saveState: vi.fn(),
}));
vi.mock("@/lib/actions/puzzles", () => actions);
vi.mock("@/lib/actions/feedback", () => ({
  setPuzzleRating: vi.fn(),
  submitFeedback: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    prefetch,
    children,
    "aria-label": label,
  }: {
    href: string;
    prefetch?: boolean;
    children: React.ReactNode;
    "aria-label"?: string;
  }) => (
    <a href={href} aria-label={label} data-prefetch={String(prefetch)}>
      {children}
    </a>
  ),
}));

const solverStub = vi.hoisted(() => ({ current: null as unknown }));
vi.mock("@/puzzles/solvers", () => ({
  getSolver: () => solverStub.current,
  ownsSlotControls: new Set(),
  ownsTouchControls: new Set(),
  ownsCheckButton: new Set(["accusation"]),
}));

const { SolveChrome } = await import("./solve-chrome");
// Restoring progress imports these on demand; a cold import of every attempt schema can outlast waitFor on a loaded CI runner.
await Promise.all([
  import("@/lib/forms/local-progress"),
  import("@/puzzles/attempt-schemas"),
]);

afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  actions.revealEpilogue.mockResolvedValue(null);
  actions.getShareFacts.mockResolvedValue({ hints: 0, streak: 1 });
  actions.checkAnswer.mockResolvedValue({
    ok: true,
    result: { correct: true },
  });
  actions.clearState.mockResolvedValue({ ok: true });
  actions.saveState.mockResolvedValue({ ok: true, savedAt: 2 });
  actions.revealCell.mockResolvedValue({ ok: true, value: "Q" });
});

const cellResults: unknown[] = [];

function Solver({
  registerCheck,
  checkCell,
  revealCell,
  initialState,
  onStateChange,
}: SolverProps) {
  useEffect(() => registerCheck(() => ({ answer: "x" })), [registerCheck]);
  return (
    <>
      <button
        type="button"
        disabled={!checkCell}
        onClick={async () => cellResults.push(await checkCell?.(1, 2, "A"))}
      >
        Cell check
      </button>
      <button
        type="button"
        disabled={!revealCell}
        onClick={async () => cellResults.push(await revealCell?.(1, 2))}
      >
        Cell reveal
      </button>
      <div role="group" aria-label="Board" tabIndex={0} />
      <output aria-label="Restored">{JSON.stringify(initialState)}</output>
      <button type="button" onClick={() => onStateChange({ answer: "abc" })}>
        Place
      </button>
      <div
        role="application"
        aria-label="Own Enter"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
      />
    </>
  );
}

solverStub.current = Solver;

const SAVED_AT = 1;

function renderChrome(
  signedIn = true,
  initialState: SolverProps["initialState"] = null,
  completion: { durationMs: number | null } | null = null,
  typeKey = "anagram",
  caseFile: { fact: string | null } | null = null,
  next: { nextHref: string; nextLabel?: string } | null = null,
  deskCaseHref: string | null = null,
) {
  render(
    <SolveChrome
      puzzleId="00000000-0000-0000-0000-000000000001"
      typeKey={typeKey}
      slug="test"
      typeName="Anagram"
      typeNames={{ anagram: "Anagram" }}
      category="Word"
      title="Test"
      difficulty={1}
      payload={{}}
      initialState={initialState}
      savedAt={initialState === null ? null : SAVED_AT}
      completion={completion}
      signedIn={signedIn}
      signInHref="/sign-in"
      nextHref={next?.nextHref ?? null}
      nextLabel={next?.nextLabel}
      caseFile={caseFile}
      deskCaseHref={deskCaseHref}
      share={{ to: "/puzzles/anagram/test", dailyDate: null }}
    />,
  );
}

describe("SolveChrome trail footer", () => {
  it("shows the fact a solved trail step yields and a link to the case file", () => {
    renderChrome(true, null, { durationMs: 1000 }, "anagram", {
      fact: "The window was frozen shut.",
    });
    expect(screen.getByTestId("trail-fact").textContent).toBe(
      "For the case file: The window was frozen shut.",
    );
    expect(
      screen.getByRole("link", { name: "The case file" }).getAttribute("href"),
    ).toBe("/snowed-in");
  });

  it("links to the case file with no fact line on a trail step that yields none", () => {
    renderChrome(true, null, { durationMs: 1000 }, "anagram", { fact: null });
    expect(screen.queryByTestId("trail-fact")).toBeNull();
    expect(screen.getByRole("link", { name: "The case file" })).toBeTruthy();
  });

  it("words the way on for the hotel on a trail step, and keeps the Casebook's wording elsewhere", () => {
    renderChrome(true, null, { durationMs: 1000 }, "anagram", { fact: null }, {
      nextHref: "/puzzles/caesar/next",
      nextLabel: "Next clue",
    });
    expect(
      screen.getByRole("link", { name: "Next clue" }).getAttribute("href"),
    ).toBe("/puzzles/caesar/next");
    expect(screen.queryByText("Next in volume")).toBeNull();
    cleanup();
    renderChrome(true, null, { durationMs: 1000 }, "anagram", null, {
      nextHref: "/puzzles/caesar/next",
    });
    expect(screen.getByRole("link", { name: "Next in volume" })).toBeTruthy();
  });

  it("adds nothing outside the trail, and nothing before the puzzle is solved", () => {
    renderChrome(true, null, { durationMs: 1000 });
    expect(screen.queryByTestId("trail-fact")).toBeNull();
    expect(screen.queryByRole("link", { name: "The case file" })).toBeNull();
    cleanup();
    renderChrome(true, null, null, "anagram", { fact: "A fact." });
    expect(screen.queryByTestId("trail-fact")).toBeNull();
  });
});

describe("SolveChrome Desk case file", () => {
  it("leads back to the file beside the usual link to another puzzle, once solved", () => {
    renderChrome(true, null, { durationMs: 1000 }, "anagram", null, null, "/#case-right-bottom");
    expect(screen.getByRole("link", { name: "The case file" }).getAttribute("href")).toBe("/#case-right-bottom");
    expect(screen.getByRole("link", { name: "Another anagram puzzle" })).toBeTruthy();
    cleanup();
    renderChrome(true, null, null, "anagram", null, null, "/#case-right-bottom");
    expect(screen.queryByRole("link", { name: "The case file" })).toBeNull();
  });
});

describe("SolveChrome back link", () => {
  afterEach(() => {
    sessionStorage.clear();
    document.documentElement.removeAttribute("data-case-open");
  });

  it("goes back to the case file from a trail step, never prefetched, and leaves the file open there", () => {
    sessionStorage.setItem("ludwig:launch-origin", "/this-week");
    renderChrome(true, null, null, "anagram", { fact: null });
    const links = screen.getAllByRole("link", { name: "Back to the case file" });
    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link.getAttribute("href")).toBe("/snowed-in");
      expect(link.getAttribute("data-prefetch")).toBe("false");
    }
    expect(sessionStorage.getItem("ludwig:snowed-in-open")).toBe("1");
    expect(document.documentElement.hasAttribute("data-case-open")).toBe(true);
  });

  it("keeps the launch origin off the trail and leaves the case file alone", () => {
    sessionStorage.setItem("ludwig:launch-origin", "/this-week");
    renderChrome(true, null, null, "anagram", null);
    expect(screen.getAllByRole("link", { name: "Back to This Week" })[0].getAttribute("href")).toBe(
      "/this-week",
    );
    expect(screen.queryByRole("link", { name: "Back to the case file" })).toBeNull();
    expect(sessionStorage.getItem("ludwig:snowed-in-open")).toBeNull();
  });
});

describe("SolveChrome onward links", () => {
  it("never prefetch: a prefetch of a route reached by a dynamic navigation comes back empty on Vercel and the first press does nothing", () => {
    renderChrome(true, null, { durationMs: 1000 }, "anagram", { fact: null }, {
      nextHref: "/puzzles/caesar/next",
      nextLabel: "Next clue",
    });
    for (const name of ["Next clue", "The case file"]) {
      expect(
        screen.getByRole("link", { name }).getAttribute("data-prefetch"),
      ).toBe("false");
    }
    cleanup();
    renderChrome(true, null, { durationMs: 1000 }, "anagram", null, {
      nextHref: "/puzzles/caesar/next",
    });
    expect(
      screen.getByRole("link", { name: "Next in volume" }).getAttribute("data-prefetch"),
    ).toBe("false");
  });
});

describe("SolveChrome another puzzle", () => {
  const clickCheck = async () =>
    userEvent.click(screen.getAllByRole("button", { name: "Check" })[0]);

  afterEach(() => sessionStorage.clear());

  it("offers another of the type after a solve with no kind, after Next in volume", async () => {
    renderChrome(false, null, null, "kakuro", null, {
      nextHref: "/puzzles/kakuro/next",
    });
    await clickCheck();
    const link = await screen.findByRole("link", { name: "Another kakuro puzzle" });
    expect(link.getAttribute("href")).toBe("/play/kakuro");
    const links = screen.getAllByRole("link").map((l) => l.textContent);
    expect(links.indexOf("Next in volume")).toBeLessThan(
      links.indexOf("Another kakuro puzzle"),
    );
  });

  it("uses the kind's wording when the player came through it and the type belongs", async () => {
    sessionStorage.setItem("ludwig:quick-play:kind", "word-games");
    renderChrome(false);
    await clickCheck();
    const link = await screen.findByRole("link", { name: "Another word game" });
    expect(link.getAttribute("href")).toBe("/play/word-games");
    cleanup();
    sessionStorage.setItem("ludwig:quick-play:kind", "");
    renderChrome(false);
    await clickCheck();
    const any = await screen.findByRole("link", { name: "Another puzzle" });
    expect(any.getAttribute("href")).toBe("/play");
  });

  it("ignores a kind the type does not belong to", async () => {
    sessionStorage.setItem("ludwig:quick-play:kind", "sudoku");
    renderChrome(false);
    await clickCheck();
    const link = await screen.findByRole("link", { name: "Another anagram puzzle" });
    expect(link.getAttribute("href")).toBe("/play/anagram");
  });

  it("shows the default wording on a reopened puzzle whatever the kind", () => {
    sessionStorage.setItem("ludwig:quick-play:kind", "word-games");
    renderChrome(true, null, { durationMs: 1000 });
    expect(screen.getByRole("link", { name: "Another anagram puzzle" })).toBeTruthy();
  });

  it("offers any other puzzle after the case file while no next clue is open, and on the last step", () => {
    sessionStorage.setItem("ludwig:quick-play:kind", "word-games");
    renderChrome(true, null, { durationMs: 1000 }, "anagram", { fact: null });
    const links = screen.getAllByRole("link").map((l) => l.textContent);
    expect(links.indexOf("The case file")).toBeLessThan(links.indexOf("Another puzzle"));
    expect(screen.getByRole("link", { name: "Another puzzle" }).getAttribute("href")).toBe("/play");
    cleanup();
    renderChrome(true, null, { durationMs: 1000 }, "accusation", { fact: null });
    expect(screen.getByRole("link", { name: "Another puzzle" }).getAttribute("href")).toBe("/play");
  });

  it("offers only the next clue beside the case file while one is open", () => {
    renderChrome(true, null, { durationMs: 1000 }, "anagram", { fact: null }, {
      nextHref: "/puzzles/caesar/next",
      nextLabel: "Next clue",
    });
    expect(screen.getByRole("link", { name: "The case file" })).toBeTruthy();
    const hrefs = screen.getAllByRole("link").map((l) => l.getAttribute("href"));
    expect(hrefs.some((h) => h?.startsWith("/play"))).toBe(false);
  });
});

describe("SolveChrome check button", () => {
  it("leaves Check to a solver that draws its own, and keeps Reset", () => {
    renderChrome(true, null, null, "accusation");
    expect(screen.queryByRole("button", { name: "Check" })).toBeNull();
    expect(screen.getAllByRole("button", { name: "Reset" }).length).toBeGreaterThan(0);
  });

  it("shows Check for any other type", () => {
    renderChrome();
    expect(screen.getAllByRole("button", { name: "Check" }).length).toBeGreaterThan(0);
  });
});

describe("SolveChrome Enter", () => {
  it("checks once from the board, and not again once solved", async () => {
    renderChrome();
    screen.getByRole("group", { name: "Board" }).focus();
    await userEvent.keyboard("{Enter}");
    await screen.findByText(/Solved in/);
    await userEvent.keyboard("{Enter}");
    expect(actions.checkAnswer).toHaveBeenCalledTimes(1);
  });

  it("says a type's own words after a failed check, and the usual ones otherwise", async () => {
    actions.checkAnswer.mockResolvedValue({ ok: true, result: { correct: false } });
    renderChrome(true, null, null, "sightlines");
    await userEvent.click(screen.getAllByRole("button", { name: "Check" })[0]);
    await screen.findByText("Not quite. A clip blocks, a bare corner doesn't.");
    cleanup();
    renderChrome();
    await userEvent.click(screen.getAllByRole("button", { name: "Check" })[0]);
    await screen.findByText("Not quite. Keep going.");
  });

  it("drops a wrong result for an answer edited while it was checked", async () => {
    let resolve: (value: unknown) => void = () => undefined;
    actions.checkAnswer.mockReturnValue(new Promise((r) => (resolve = r)));
    renderChrome(false);
    const [check] = screen.getAllByRole("button", { name: "Check" });
    await userEvent.click(check);
    await waitFor(() => expect(actions.checkAnswer).toHaveBeenCalledTimes(1));
    await userEvent.click(screen.getByRole("button", { name: "Place" }));
    resolve({
      ok: true,
      result: { correct: false, wrongParts: [{ row: 0, col: 0 }] },
    });
    await waitFor(() =>
      expect(check).toHaveProperty("disabled", false),
    );
    expect(screen.queryByText(/Not quite/)).toBeNull();
    expect(screen.queryByText(/marked wrong/)).toBeNull();
  });

  it("leaves Enter to a solver that handles it", async () => {
    renderChrome();
    screen.getByRole("application", { name: "Own Enter" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(actions.checkAnswer).not.toHaveBeenCalled();
  });
});

describe("SolveChrome already solved", () => {
  it("opens solved with the recorded time and refuses check and reset", async () => {
    renderChrome(true, { answer: "x" }, { durationMs: 83_000 });
    expect(await screen.findByText("Solved in 01:23")).toBeTruthy();
    expect(screen.getByTestId("solved-stamp")).toBeTruthy();
    for (const name of ["Check", "Reset"]) {
      for (const button of screen.getAllByRole("button", { name })) {
        expect((button as HTMLButtonElement).disabled).toBe(true);
      }
    }
    screen.getByRole("group", { name: "Board" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(actions.checkAnswer).not.toHaveBeenCalled();
    expect(actions.clearState).not.toHaveBeenCalled();
  });

  it("opens solved from a completed local entry when signed out", async () => {
    renderChrome(false);
    await userEvent.click(await screen.findByRole("button", { name: "Place" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Check" })[0]);
    await screen.findByText(/Solved in/);
    expect(actions.revealEpilogue).not.toHaveBeenCalled();
    cleanup();
    const reveal = Promise.withResolvers<string>();
    actions.revealEpilogue.mockReturnValue(reveal.promise);
    renderChrome(false);
    await screen.findByText(/Solved in/);
    const held = () =>
      screen.getByTestId("solved-footer").className.includes("panel:hidden");
    expect(held()).toBe(true);
    reveal.resolve("Back again.");
    expect((await screen.findByTestId("epilogue")).textContent).toBe(
      "Back again.",
    );
    expect(held()).toBe(false);
    expect(actions.revealEpilogue).toHaveBeenCalledTimes(1);
  });

  it("shows the solved footer when the stored answer earns no epilogue or the request fails", async () => {
    renderChrome(false);
    await userEvent.click(await screen.findByRole("button", { name: "Place" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Check" })[0]);
    await screen.findByText(/Solved in/);
    for (const outcome of [
      () => Promise.resolve(null),
      () => Promise.reject(new Error("offline")),
    ]) {
      cleanup();
      actions.revealEpilogue.mockImplementation(outcome);
      renderChrome(false);
      await screen.findByText(/Solved in/);
      await waitFor(() =>
        expect(
          screen.getByTestId("solved-footer").className,
        ).not.toContain("panel:hidden"),
      );
      expect(screen.queryByTestId("epilogue")).toBeNull();
    }
  });

  it("asks nothing of the server for an epilogue when signed in", async () => {
    renderChrome(true, { answer: "x" }, { durationMs: 83_000 });
    await screen.findByTestId("solved-stamp");
    expect(actions.revealEpilogue).not.toHaveBeenCalled();
  });

  it("saves no edit made after solving", async () => {
    renderChrome(true, { answer: "x" }, { durationMs: 83_000 });
    await screen.findByTestId("solved-stamp");
    await userEvent.click(screen.getByRole("button", { name: "Place" }));
    cleanup();
    expect(actions.saveState).not.toHaveBeenCalled();
  });

  it("freezes the solver and the bottom slot once solved", async () => {
    renderChrome();
    expect(screen.getByTestId("solver").hasAttribute("inert")).toBe(false);
    expect(screen.getByTestId("solve-slot").hasAttribute("inert")).toBe(false);
    screen.getByRole("group", { name: "Board" }).focus();
    await userEvent.keyboard("{Enter}");
    await screen.findByTestId("solved-stamp");
    expect(screen.getByTestId("solver").hasAttribute("inert")).toBe(true);
    expect(screen.getByTestId("solve-slot").hasAttribute("inert")).toBe(true);
  });

  it("moves focus out of the frozen solver to the solved footer", async () => {
    renderChrome();
    screen.getByRole("group", { name: "Board" }).focus();
    await userEvent.keyboard("{Enter}");
    await screen.findByTestId("solved-stamp");
    expect(document.activeElement).toBe(screen.getByTestId("solved-footer"));
  });

  it("freezes the solver on opening an already solved puzzle", async () => {
    renderChrome(true, { answer: "x" }, { durationMs: 83_000 });
    await screen.findByTestId("solved-stamp");
    expect(screen.getByTestId("solver").hasAttribute("inert")).toBe(true);
    expect(screen.getByTestId("solve-slot").hasAttribute("inert")).toBe(true);
    expect(document.activeElement).toBe(document.body);
  });
});

describe("SolveChrome Reset", () => {
  it("clears the saved state when signed in", async () => {
    renderChrome();
    await userEvent.click(screen.getAllByRole("button", { name: "Reset" })[0]);
    expect(actions.clearState).toHaveBeenCalledWith(
      "00000000-0000-0000-0000-000000000001",
    );
  });

  it("clears the local entry and calls no action when signed out", async () => {
    renderChrome(false);
    await userEvent.click(await screen.findByRole("button", { name: "Place" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Reset" })[0]);
    expect(actions.clearState).not.toHaveBeenCalled();
    expect(localStorage.getItem(progressKey)).toBeNull();
  });
});

const progressKey = "ludwig:progress:00000000-0000-0000-0000-000000000001";

describe("SolveChrome signed out", () => {
  it("saves state to localStorage without calling saveState, and restores it", async () => {
    renderChrome(false);
    await userEvent.click(await screen.findByRole("button", { name: "Place" }));
    expect(actions.saveState).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem(progressKey) ?? "").state).toEqual({
      answer: "abc",
    });
    cleanup();
    renderChrome(false);
    await waitFor(() =>
      expect(screen.getByLabelText("Restored").textContent).toBe(
        '{"answer":"abc"}',
      ),
    );
  });

  it("checks through the action and marks the local entry complete", async () => {
    renderChrome(false);
    await userEvent.click(await screen.findByRole("button", { name: "Place" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Check" })[0]);
    await screen.findByText(/Solved in/);
    expect(actions.checkAnswer).toHaveBeenCalledTimes(1);
    const stored = JSON.parse(localStorage.getItem(progressKey) ?? "");
    expect(stored.completedAt).toBeTypeOf("number");
    expect(stored.durationMs).toBeTypeOf("number");
  });

  it("discards a corrupt entry and loads fresh", async () => {
    localStorage.setItem(progressKey, "{bad");
    renderChrome(false);
    expect((await screen.findByLabelText("Restored")).textContent).toBe("null");
    expect(localStorage.getItem(progressKey)).toBeNull();
  });

  it("puts the empty board back, unsolved, when a finished entry fails its schema", async () => {
    localStorage.setItem(progressKey, JSON.stringify({ typeKey: "anagram", state: { answer: 5 }, startedAt: 1, completedAt: 2, durationMs: 3 }));
    renderChrome(false);
    expect(screen.getByLabelText("Restored").textContent).toBe('{"answer":5}');
    await waitFor(() => expect(screen.getByLabelText("Restored").textContent).toBe("null"));
    expect(screen.queryByText(/Solved in/)).toBeNull();
    expect(localStorage.getItem(progressKey)).toBeNull();
    expect(actions.revealEpilogue).not.toHaveBeenCalled();
  });

  it("keeps a move made on an entry that fails its schema, once the move has made it whole", async () => {
    localStorage.setItem(progressKey, JSON.stringify({ typeKey: "anagram", state: { answer: 5 }, startedAt: 1 }));
    renderChrome(false);
    screen.getByRole("button", { name: "Place" }).click();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(JSON.parse(localStorage.getItem(progressKey) ?? "").state).toEqual({ answer: "abc" });
  });

  it("still works when localStorage throws", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    renderChrome(false);
    await userEvent.click(await screen.findByRole("button", { name: "Place" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Check" })[0]);
    await screen.findByText(/Solved in/);
    vi.restoreAllMocks();
  });
});

describe("SolveChrome signed in with a local entry awaiting merge", () => {
  const localEntry = JSON.stringify({
    typeKey: "anagram",
    state: { answer: "abc" },
    startedAt: 1,
  });

  it("resumes the local state when the server has none", async () => {
    localStorage.setItem(progressKey, localEntry);
    renderChrome(true);
    await waitFor(() =>
      expect(screen.getByLabelText("Restored").textContent).toBe(
        '{"answer":"abc"}',
      ),
    );
  });

  it("never sends the account a move made on a copy that fails its schema", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    localStorage.setItem(progressKey, JSON.stringify({ typeKey: "anagram", state: { answer: 5 }, startedAt: 1, base: SAVED_AT }));
    renderChrome(true, { answer: "srv" });
    expect(screen.getByLabelText("Restored").textContent).toBe('{"answer":5}');
    screen.getByRole("button", { name: "Place" }).click();
    await waitFor(() => expect(screen.getByLabelText("Restored").textContent).toBe('{"answer":"srv"}'));
    await vi.advanceTimersByTimeAsync(2000);
    expect(actions.saveState).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  describe("that the solver cannot draw", () => {
    function Fussy(props: SolverProps) {
      if ((props.initialState as { answer: string } | null)?.answer === "abc") throw new Error("cannot draw");
      return Solver(props);
    }
    beforeEach(() => {
      solverStub.current = Fussy;
      vi.spyOn(console, "error").mockImplementation(() => {});
    });
    afterEach(() => {
      solverStub.current = Solver;
      vi.restoreAllMocks();
    });

    it.each([true, false])("shows what the page came with, and keeps the entry (signed in: %s)", async (signedIn) => {
      localStorage.setItem(progressKey, localEntry);
      renderChrome(signedIn);
      expect(screen.getByLabelText("Restored").textContent).toBe("null");
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(screen.getByLabelText("Restored").textContent).toBe("null");
      expect(localStorage.getItem(progressKey)).toBe(localEntry);
    });

    it("still breaks when the state the page came with is the one at fault", () => {
      expect(() => renderChrome(true, { answer: "abc" })).toThrow("cannot draw");
    });
  });

  it("keeps the server state when there is one", async () => {
    localStorage.setItem(progressKey, localEntry);
    renderChrome(true, { answer: "srv" });
    expect((await screen.findByLabelText("Restored")).textContent).toBe(
      '{"answer":"srv"}',
    );
  });
});

describe("SolveChrome cell hooks", () => {
  beforeEach(() => {
    cellResults.length = 0;
  });

  it("checks and reveals one cell through the actions", async () => {
    renderChrome();
    await userEvent.click(screen.getByRole("button", { name: "Cell check" }));
    await userEvent.click(screen.getByRole("button", { name: "Cell reveal" }));
    expect(actions.checkAnswer).toHaveBeenCalledWith(
      "00000000-0000-0000-0000-000000000001",
      null,
      { mode: "cell", row: 1, col: 2, value: "A" },
    );
    expect(actions.revealCell).toHaveBeenCalledWith(
      "00000000-0000-0000-0000-000000000001",
      1,
      2,
    );
    expect(cellResults).toEqual([true, "Q"]);
  });

  it("asks a signed-out player to sign in and calls no action", async () => {
    renderChrome(false);
    await userEvent.click(
      await screen.findByRole("button", { name: "Cell check" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Cell reveal" }));
    expect(actions.checkAnswer).not.toHaveBeenCalled();
    expect(actions.revealCell).not.toHaveBeenCalled();
    expect(cellResults).toEqual([null, null]);
    expect(screen.getByRole("link", { name: "Sign in" })).toBeTruthy();
  });

  it("shows an error when the action fails", async () => {
    actions.revealCell.mockResolvedValue({ ok: false, error: "invalid" });
    renderChrome();
    await userEvent.click(screen.getByRole("button", { name: "Cell reveal" }));
    expect(cellResults).toEqual([null]);
    expect(screen.getByText(/could not be completed/)).toBeTruthy();
  });

  it("withholds the cell hooks once the puzzle is solved", async () => {
    renderChrome();
    screen.getByRole("group", { name: "Board" }).focus();
    await userEvent.keyboard("{Enter}");
    await screen.findByText(/Solved in/);
    expect(screen.getByRole("button", { name: "Cell check" })).toHaveProperty(
      "disabled",
      true,
    );
    expect(screen.getByRole("button", { name: "Cell reveal" })).toHaveProperty(
      "disabled",
      true,
    );
  });
});

describe("SolveChrome pending save", () => {
  afterEach(() => vi.restoreAllMocks());

  it("sends one save when Check and unmount follow a state change", async () => {
    renderChrome();
    await userEvent.click(screen.getByRole("button", { name: "Place" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Check" })[0]);
    await screen.findByText(/Solved in/);
    cleanup();
    expect(actions.saveState).toHaveBeenCalledTimes(1);
    expect(actions.saveState).toHaveBeenCalledWith(
      "00000000-0000-0000-0000-000000000001",
      { answer: "abc" },
    );
    expect(actions.saveState.mock.invocationCallOrder[0]).toBeLessThan(
      actions.checkAnswer.mock.invocationCallOrder[0],
    );
  });

  it("flushes on unmount within the debounce window", async () => {
    renderChrome();
    await userEvent.click(screen.getByRole("button", { name: "Place" }));
    expect(actions.saveState).not.toHaveBeenCalled();
    cleanup();
    expect(actions.saveState).toHaveBeenCalledTimes(1);
  });

  it("flushes when the page is hidden, once", async () => {
    renderChrome();
    await userEvent.click(screen.getByRole("button", { name: "Place" }));
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("pagehide"));
    cleanup();
    expect(actions.saveState).toHaveBeenCalledTimes(1);
  });

  it("sends nothing when no state changed", () => {
    renderChrome();
    cleanup();
    expect(actions.saveState).not.toHaveBeenCalled();
  });
});

describe("SolveChrome offline, signed in", () => {
  const id = "00000000-0000-0000-0000-000000000001";
  const key = `ludwig:progress:${id}`;
  const online = (value: boolean) => vi.spyOn(navigator, "onLine", "get").mockReturnValue(value);
  const place = () => userEvent.click(screen.getByRole("button", { name: "Place" }));
  const kept = () => JSON.parse(localStorage.getItem(key) ?? "null");

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("holds the work with what it was carried on from, and sends both on reconnecting", async () => {
    renderChrome(true, { answer: "a" });
    online(false);
    await place();
    expect(kept()).toMatchObject({ state: { answer: "abc" }, base: SAVED_AT });
    expect(actions.saveState).not.toHaveBeenCalled();

    online(true);
    window.dispatchEvent(new Event("online"));
    await vi.waitFor(() => expect(kept()).toBeNull());
    expect(actions.saveState).toHaveBeenCalledExactlyOnceWith(id, { answer: "abc" }, { base: SAVED_AT, sent: [] });
  });

  it("says so when the account has moved on, and keeps offering the work as held", async () => {
    actions.saveState.mockResolvedValue({ ok: false, error: "moved_on" });
    renderChrome(true, { answer: "a" });
    online(false);
    await place();
    online(true);
    window.dispatchEvent(new Event("online"));
    await screen.findByText(/carried on with this puzzle elsewhere/);
    expect(kept()).toMatchObject({ base: SAVED_AT });
  });

  it("remembers a save whose answer never came back", async () => {
    actions.saveState.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    renderChrome(true, { answer: "a" });
    await place();
    await vi.waitFor(() => expect(kept()).toMatchObject({ base: SAVED_AT, sent: [{ answer: "abc" }] }), { timeout: 3000 });
    window.dispatchEvent(new Event("online"));
    await vi.waitFor(() => expect(kept()).toBeNull());
    expect(actions.saveState).toHaveBeenLastCalledWith(id, { answer: "abc" }, { base: SAVED_AT, sent: [{ answer: "abc" }] });
  });

  it("waits for a held save's answer before sending the next, which follows it", async () => {
    let answer: (result: unknown) => void = () => {};
    actions.saveState.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    renderChrome(true, { answer: "a" });
    online(false);
    await place();
    online(true);
    window.dispatchEvent(new Event("online"));
    await vi.waitFor(() => expect(actions.saveState).toHaveBeenCalledTimes(1));
    await place();
    window.dispatchEvent(new Event("pagehide"));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(actions.saveState).toHaveBeenCalledTimes(1);
    answer({ ok: true, savedAt: 7 });
    await vi.waitFor(() => expect(actions.saveState).toHaveBeenLastCalledWith(id, { answer: "abc" }, { base: 7, sent: [] }));
  });

  it("remembers a save the server keeps refusing once, so later ones still have room", async () => {
    actions.saveState.mockRejectedValue(new Error("made up"));
    renderChrome(true, { answer: "a" });
    await place();
    for (const attempts of [1, 2, 3]) {
      window.dispatchEvent(new Event("online"));
      await vi.waitFor(() => expect(actions.saveState).toHaveBeenCalledTimes(attempts));
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    expect(kept()).toMatchObject({ state: { answer: "abc" }, base: SAVED_AT, sent: [{ answer: "abc" }] });
  });

  it("stops saying the work is not saved once it is", async () => {
    actions.saveState.mockRejectedValueOnce(new Error("made up"));
    renderChrome(true, { answer: "a" });
    await place();
    window.dispatchEvent(new Event("online"));
    await screen.findByText("Your progress could not be saved.");
    window.dispatchEvent(new Event("online"));
    await vi.waitFor(() => expect(kept()).toBeNull());
    await vi.waitFor(() => expect(screen.queryByText("Your progress could not be saved.")).toBeNull());
  });

  it("sends a save that failed no more once the puzzle is solved, which would read as work done elsewhere", async () => {
    actions.saveState.mockRejectedValueOnce(new Error("made up"));
    renderChrome(true, { answer: "a" });
    await place();
    await userEvent.click(screen.getAllByRole("button", { name: "Check" })[0]);
    await screen.findByTestId("solved-footer");
    expect(kept()).toMatchObject({ state: { answer: "abc" }, completedAt: expect.any(Number) });
    actions.saveState.mockResolvedValue({ ok: false, error: "moved_on" });
    window.dispatchEvent(new Event("online"));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(actions.saveState).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/carried on with this puzzle elsewhere/)).toBeNull();
  });
});
