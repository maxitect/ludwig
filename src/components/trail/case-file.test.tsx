// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TrailSlot } from "./trail-step-states";

const actions = vi.hoisted(() => ({ revealCaseClosing: vi.fn() }));
vi.mock("@/lib/actions/trail", () => actions);

const { TrailStepList } = await import("./trail-step-list");
await Promise.all([
  import("@/lib/forms/local-progress"),
  import("@/puzzles/attempt-schemas"),
]);

afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

const slots: TrailSlot[] = [1, 2, 3, 4, 5, 6, 7].map((position) => ({
  position,
  postmark: `${19 + position} December`,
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
      closing={solved.includes(7) ? CLOSING : null}
    />,
  );

const CHOICES = {
  choices: [
    { kind: "who", optionId: "00000000-0000-4000-8000-000000000001" },
    { kind: "how", optionId: "00000000-0000-4000-8000-000000000002" },
    { kind: "when", optionId: "00000000-0000-4000-8000-000000000003" },
  ],
};

function solveLocally(position: number, typeKey: string, state: unknown) {
  localStorage.setItem(
    `ludwig:progress:id-${position}`,
    JSON.stringify({
      typeKey,
      state,
      startedAt: 1,
      completedAt: 2,
      durationMs: 1,
    }),
  );
}

const renderSignedOut = () =>
  render(
    <TrailStepList slots={slots} serverSolved={null} facts={facts} closing={null} />,
  );

const shown = () =>
  [...document.querySelectorAll("[data-fact]")].map((li) => li.textContent);

describe("the case file", () => {
  it("is a blank report while no step is solved: six ruled lines and no fact", () => {
    renderList([]);
    expect(screen.getByTestId("case-file")).toBeTruthy();
    expect(shown()).toEqual([]);
    expect(screen.getAllByText(/^Step \d: not yet known\.$/)).toHaveLength(6);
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

  it("leaves the line of a step that is not solved blank", () => {
    renderList([2]);
    expect(shown()).toEqual(["2Step 2: Fact 2."]);
    expect(screen.getByText("Step 1: not yet known.")).toBeTruthy();
    expect(screen.queryByText("Step 2: not yet known.")).toBeNull();
  });

  it("shows all six facts and the finished state once step 7 is solved", () => {
    renderList([1, 2, 3, 4, 5, 6, 7]);
    expect(shown()).toHaveLength(6);
    expect(screen.getByTestId("case-closed").textContent).toContain(CLOSING);
    expect(screen.getByTestId("case-stamp").textContent).toBe("Closed");
    expect(screen.getByRole("button", { name: "Share" })).toBeTruthy();
  });

  it("does not show the finished state while step 7 is unsolved", () => {
    renderList([1, 2, 3, 4, 5, 6]);
    expect(screen.queryByTestId("case-closed")).toBeNull();
    expect(screen.queryByText(CLOSING)).toBeNull();
    expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
  });
});

describe("sharing the closed case", () => {
  afterEach(() => {
    Object.assign(navigator, { share: undefined });
  });

  it("shares the title, that it is closed and the steps solved, and no fact or closing text", async () => {
    const user = userEvent.setup();
    const share = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { share });
    renderList([1, 2, 3, 4, 5, 6, 7]);
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Share" }).hasAttribute("disabled"),
      ).toBe(false),
    );
    await user.click(screen.getByRole("button", { name: "Share" }));
    expect(share).toHaveBeenCalledWith({
      text: "The Snowed-In Case\nCase closed\n7 of 7 steps solved",
      url: `${location.origin}/go/share-trail?to=%2Fsnowed-in`,
    });
  });
});

describe("the closing, signed out", () => {
  it("asks the server with the stored accusation and shows what it returns", async () => {
    solveLocally(1, "anagram", { answer: "x" });
    solveLocally(7, "accusation", CHOICES);
    actions.revealCaseClosing.mockResolvedValue(CLOSING);
    renderSignedOut();
    await waitFor(() =>
      expect(screen.getByTestId("case-closed").textContent).toContain(CLOSING),
    );
    expect(actions.revealCaseClosing).toHaveBeenCalledExactlyOnceWith(
      "id-7",
      CHOICES,
    );
    expect(shown()).toEqual(["1Step 1: Fact 1."]);
  });

  it("does not ask while step 7 is unsolved", async () => {
    solveLocally(1, "anagram", { answer: "x" });
    renderSignedOut();
    await waitFor(() => expect(shown()).toHaveLength(1));
    expect(actions.revealCaseClosing).not.toHaveBeenCalled();
    expect(screen.queryByTestId("case-closed")).toBeNull();
  });

  it("shows no closing when the server does not accept the stored accusation", async () => {
    solveLocally(7, "accusation", CHOICES);
    actions.revealCaseClosing.mockResolvedValue(null);
    renderSignedOut();
    await waitFor(() =>
      expect(document.querySelectorAll("li[data-state=solved]")).toHaveLength(1),
    );
    expect(actions.revealCaseClosing).toHaveBeenCalled();
    expect(screen.queryByTestId("case-closed")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
  });

  it("says so when the closing cannot be fetched", async () => {
    solveLocally(7, "accusation", CHOICES);
    actions.revealCaseClosing.mockRejectedValue(new Error("offline"));
    renderSignedOut();
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toContain(
        "could not be fetched",
      ),
    );
    expect(screen.queryByTestId("case-closed")).toBeNull();
    expect(screen.getByRole("button", { name: "Share" })).toBeTruthy();
  });
});
