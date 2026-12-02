import { describe, expect, it } from "vitest";
import { allChecksVerdict } from "./merge-gate";

const changes = { name: "changes", status: "completed", conclusion: "success" };

describe("allChecksVerdict", () => {
  it("is pending while only changes and the Vercel checks have reported", () => {
    const runs = [changes, { name: "Vercel", status: "completed", conclusion: "success" }];
    expect(allChecksVerdict(runs).state).toBe("pending");
  });

  it("is pending while all-checks is queued or running", () => {
    for (const status of ["queued", "in_progress"]) {
      const runs = [changes, { name: "all-checks", status, conclusion: null }];
      expect(allChecksVerdict(runs).state).toBe("pending");
    }
  });

  it("fails when all-checks failed or was cancelled", () => {
    for (const conclusion of ["failure", "cancelled"]) {
      const runs = [{ name: "all-checks", status: "completed", conclusion }];
      expect(allChecksVerdict(runs).state).toBe("fail");
    }
  });

  it("passes when all-checks succeeded", () => {
    const runs = [changes, { name: "all-checks", status: "completed", conclusion: "success" }];
    expect(allChecksVerdict(runs).state).toBe("pass");
  });
});
