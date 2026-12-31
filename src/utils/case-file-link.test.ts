import { describe, expect, it } from "vitest";
import { caseFileHref, caseSlugInHash } from "./case-file-link";

describe("the case file link", () => {
  it("is read back from the Desk's hash", () => {
    const { pathname, hash } = new URL(caseFileHref("a-case"), "https://example.test");
    expect(pathname).toBe("/");
    expect(caseSlugInHash(hash)).toBe("a-case");
    expect(caseSlugInHash("#drawers")).toBeNull();
    expect(caseSlugInHash("")).toBeNull();
  });
});
