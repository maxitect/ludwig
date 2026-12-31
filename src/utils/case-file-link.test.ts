import { describe, expect, it } from "vitest";
import { caseFileHref, casePlaceInHash } from "./case-file-link";

describe("the case file link", () => {
  it("is read back from the Desk's hash", () => {
    const { pathname, hash } = new URL(caseFileHref("right-bottom"), "https://example.test");
    expect(pathname).toBe("/");
    expect(casePlaceInHash(hash)).toBe("right-bottom");
    expect(casePlaceInHash("#drawers")).toBeNull();
    expect(casePlaceInHash("")).toBeNull();
  });
});
