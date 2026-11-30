// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LEAD_INS } from "@/config/trail";
import { TrailLeadIn } from "./trail-lead-in";

afterEach(cleanup);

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
});
