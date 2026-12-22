import { describe, expect, it } from "vitest";
import { allChecksVerdict, e2eStampProblem } from "./merge-gate";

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

  it("does not read a draft's skipped run as green", () => {
    const skipped = { name: "all-checks", status: "completed", conclusion: "skipped" };
    expect(allChecksVerdict([skipped]).state).toBe("pending");
    const ready = { name: "all-checks", status: "completed", conclusion: "success" };
    expect(allChecksVerdict([skipped, ready]).state).toBe("pass");
    expect(allChecksVerdict([skipped, { ...ready, conclusion: "failure" }]).state).toBe("fail");
  });
});

describe("e2eStampProblem", () => {
  it("allows a stamp that lists the specs run, or had none to run", () => {
    expect(e2eStampProblem("e2e: every spec (2): e2e/a.spec.ts e2e/b.spec.ts on desktop")).toBeUndefined();
    expect(e2eStampProblem("e2e: skipped (no app files changed)")).toBeUndefined();
  });

  it("refuses the old stamp that left every spec to CI, and a stamp with no e2e line", () => {
    expect(e2eStampProblem("e2e: skipped (CI runs every spec)")).toMatch(/no longer runs them/);
    expect(e2eStampProblem(undefined)).toMatch(/predates the e2e step/);
  });
});
