// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OUTAGE_DIGEST } from "@/utils/outage";

const report = vi.hoisted(() => vi.fn());
vi.mock("@/lib/sentry/browser", () => ({ reportBrowserError: report }));

const { ErrorNotice } = await import("./error-notice");

afterEach(() => {
  cleanup();
  report.mockClear();
});

describe("ErrorNotice", () => {
  it("apologises for an outage, offers to try again and leads to About", async () => {
    const retry = vi.fn();
    render(<ErrorNotice error={Object.assign(new Error("omitted"), { digest: OUTAGE_DIGEST })} retry={retry} />);
    expect(screen.getByRole("heading", { name: /service disruption/i })).toBeDefined();
    expect(screen.getByText(/anything already saved to your account is safe/)).toBeDefined();
    expect(screen.queryByText(/quota|neon/i)).toBeNull();
    expect(screen.getByRole("link", { name: "About this site" }).getAttribute("href")).toBe("/about");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalled();
    expect(report).not.toHaveBeenCalled();
  });

  it("says only that something broke for any other failure, and reports one from the browser", () => {
    const error = new TypeError("x is not a function");
    render(<ErrorNotice error={error} retry={vi.fn()} />);
    expect(screen.getByRole("heading", { name: /something broke/i })).toBeDefined();
    expect(screen.queryByText(/service disruption/i)).toBeNull();
    expect(report).toHaveBeenCalledWith(error);
  });
});
