// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ContextGuard } from "./context-guard";

const canvas = document.createElement("canvas");
const invalidate = vi.fn();

vi.mock("@react-three/fiber", () => ({
  useThree: (select: (state: object) => unknown) => select({ gl: { domElement: canvas }, invalidate }),
}));

const fire = (type: "lost" | "restored") => canvas.dispatchEvent(new Event(`webglcontext${type}`, { cancelable: true }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  invalidate.mockClear();
});

function guard() {
  const onLost = vi.fn();
  render(<ContextGuard onLost={onLost} />);
  return onLost;
}

it("redraws a context that comes back in time", () => {
  const onLost = guard();
  fire("lost");
  vi.advanceTimersByTime(3_999);
  fire("restored");
  vi.advanceTimersByTime(10_000);
  expect(invalidate).toHaveBeenCalledOnce();
  expect(onLost).not.toHaveBeenCalled();
});

it("gives up on a context that does not come back", () => {
  const onLost = guard();
  fire("lost");
  vi.advanceTimersByTime(4_000);
  expect(onLost).toHaveBeenCalledOnce();
});

it("gives up at the third loss, however fast it returns", () => {
  const onLost = guard();
  for (let loss = 1; loss <= 2; loss++) {
    fire("lost");
    fire("restored");
  }
  expect(onLost).not.toHaveBeenCalled();
  fire("lost");
  expect(onLost).toHaveBeenCalledOnce();
});
