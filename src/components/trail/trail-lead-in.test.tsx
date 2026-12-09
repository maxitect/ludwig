// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LEAD_INS } from "@/config/trail";
import { TrailLeadIn } from "./trail-lead-in";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("TrailLeadIn", () => {
  it("renders a trail step's lead-in", () => {
    const { container } = render(<TrailLeadIn slug="the-guest-register" />);
    expect(container.querySelector("[data-trail-lead-in]")?.textContent).toBe(
      LEAD_INS["the-guest-register"],
    );
  });

  it("renders nothing for a puzzle outside the trail", () => {
    const { container } = render(<TrailLeadIn slug="evening-bells" />);
    expect(container.innerHTML).toBe("");
  });

  it("folds on touch once play starts and unfolds on a tap", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    render(<TrailLeadIn slug="the-guest-register" />);
    const button = screen.getByRole("button");
    expect(button.getAttribute("aria-expanded")).toBe("true");
    fireEvent.pointerDown(document.body);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(document.body);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
  });

  it("stays put for a press on a link, so the header does not move under the finger", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    render(
      <>
        <a href="/snowed-in">Back to the case file</a>
        <TrailLeadIn slug="the-guest-register" />
      </>,
    );
    fireEvent.click(screen.getByRole("link"));
    expect(screen.getByRole("button").getAttribute("aria-expanded")).toBe("true");
  });
});
