import { describe, expect, it } from "vitest";
import { fitLine, lineWidth } from "./fit-line";

describe("fitLine", () => {
  it("keeps a line that fits", () => {
    expect(fitLine("Lark is a knave.", 11.5, "regular")).toBe("Lark is a knave.");
  });

  it("cuts at the last word break and ends on an ellipsis", () => {
    expect(fitLine("Sarah, Tom, Priya, Nadia", 6.5, "regular")).toBe("Sarah, Tom…");
  });

  it("cuts inside a word when a break would lose more than half the line", () => {
    expect(fitLine("THE NATURALHISTORY", 6, "display")).toBe("THE NATU…");
  });

  it("never returns a line wider than its room", () => {
    for (const room of [3, 5, 8, 11.5]) {
      expect(lineWidth(fitLine("Basement, Ground, First, Second", room, "bold"), "bold")).toBeLessThanOrEqual(room);
    }
  });

  it("counts a character outside the tables as the widest glyph", () => {
    expect(lineWidth("♔", "regular")).toBeGreaterThanOrEqual(lineWidth("W", "regular"));
  });
});
