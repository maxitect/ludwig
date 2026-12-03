import { describe, expect, it } from "vitest";
import { readableCssRules } from "./readable-css-rules";

const rule = (cssText: string) => ({ cssText }) as CSSRule;
const sheet = (...rules: CSSRule[]) => ({ cssRules: rules as unknown as CSSRuleList });
const crossOrigin = {
  get cssRules(): CSSRuleList {
    throw new DOMException("Not allowed to access cross-origin stylesheet", "SecurityError");
  },
};

describe("readableCssRules", () => {
  it("returns every rule of readable sheets in order", () => {
    const [a, b, c] = [rule("a"), rule("b"), rule("c")];
    expect(readableCssRules([sheet(a, b), sheet(c)])).toEqual([a, b, c]);
  });

  it("skips a cross-origin sheet whose rules throw", () => {
    const [a, b] = [rule("a"), rule("b")];
    expect(readableCssRules([sheet(a), crossOrigin, sheet(b)])).toEqual([a, b]);
  });

  it("returns nothing when no sheet is readable", () => {
    expect(readableCssRules([crossOrigin])).toEqual([]);
  });
});
