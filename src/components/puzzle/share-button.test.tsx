// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({ getShareFacts: vi.fn() }));
vi.mock("@/lib/actions/puzzles", () => actions);

const { ShareButton } = await import("./share-button");

const props = {
  puzzleId: "00000000-0000-0000-0000-000000000001",
  title: "Crossing Point",
  typeName: "Anagram",
  dailyDate: null,
  durationMs: 61_000,
  to: "/puzzles/anagram/crossing-point",
};

afterEach(() => {
  cleanup();
  Object.assign(navigator, { share: undefined });
});

beforeEach(() => {
  vi.clearAllMocks();
  actions.getShareFacts.mockResolvedValue({ hints: 1, streak: 3 });
});

describe("ShareButton", () => {
  it("copies the result to the clipboard signed out, without a streak", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    render(<ShareButton {...props} signedIn={false} />);
    await user.click(screen.getByRole("button", { name: "Share" }));
    expect(writeText).toHaveBeenCalledWith(
      `Crossing Point\nSolved in 01:01\nNo hints\n${location.origin}/go/share-solve?to=%2Fpuzzles%2Fanagram%2Fcrossing-point`,
    );
    expect(screen.getByRole("status").textContent).toBe("Copied to the clipboard.");
    expect(actions.getShareFacts).not.toHaveBeenCalled();
  });

  it("opens the share sheet signed in, with the hints and streak", async () => {
    const user = userEvent.setup();
    const share = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { share });
    render(<ShareButton {...props} signedIn />);
    const button = screen.getByRole("button", { name: "Share" });
    await waitFor(() => expect(button.hasAttribute("disabled")).toBe(false));
    await user.click(button);
    expect(share).toHaveBeenCalledWith({
      text: "Crossing Point\nSolved in 01:01\n1 hint used\nStreak: 3 days",
      url: `${location.origin}/go/share-solve?to=%2Fpuzzles%2Fanagram%2Fcrossing-point`,
    });
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("leaves out the hints and streak signed in when they cannot be read", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    actions.getShareFacts.mockRejectedValue(new Error("offline"));
    render(<ShareButton {...props} signedIn />);
    const button = screen.getByRole("button", { name: "Share" });
    await waitFor(() => expect(button.hasAttribute("disabled")).toBe(false));
    await user.click(button);
    expect(writeText).toHaveBeenCalledWith(
      `Crossing Point\nSolved in 01:01\n${location.origin}/go/share-solve?to=%2Fpuzzles%2Fanagram%2Fcrossing-point`,
    );
  });

  it("says nothing when the share sheet is cancelled", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    Object.assign(navigator, {
      share: vi.fn().mockRejectedValue(new DOMException("Cancelled", "AbortError")),
    });
    render(<ShareButton {...props} signedIn={false} />);
    await user.click(screen.getByRole("button", { name: "Share" }));
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toBe("");
  });
});
