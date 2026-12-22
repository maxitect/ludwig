import { describe, expect, it } from "vitest";
import { allChecksVerdict, e2eStampProblem, parseSelection } from "./merge-gate";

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

  it("waits for a second run that has not created its all-checks yet", () => {
    const old = { name: "all-checks", status: "completed", conclusion: "success" };
    const rerun = { name: "validate", status: "in_progress", conclusion: null };
    expect(allChecksVerdict([rerun, old]).state).toBe("pending");
  });

  it("fails a cancelled all-checks", () => {
    expect(allChecksVerdict([{ name: "all-checks", status: "completed", conclusion: "cancelled" }]).state).toBe("fail");
  });
});

describe("e2eStampProblem", () => {
  const none = parseSelection("e2e=false\ne2e_specs=\nvisual_specs=\ne2e_trail_specs=");
  const every = parseSelection("e2e runs every spec: src/app/layout.tsx\nvisual_specs=\ne2e=true\ne2e_specs=e2e/a.spec.ts e2e/b.spec.ts\ne2e_trail_specs=");
  const trail = parseSelection("visual_specs=e2e/v.spec.ts\ne2e=true\ne2e_specs=e2e/a.spec.ts e2e/trail.spec.ts\ne2e_trail_specs=e2e/trail.spec.ts");

  it("allows a stamp that lists the specs the branch selects, or had none to run", () => {
    expect(every.every).toBe("src/app/layout.tsx");
    expect(e2eStampProblem("e2e: every spec (2): e2e/a.spec.ts e2e/b.spec.ts on desktop", every)).toBeUndefined();
    expect(e2eStampProblem("e2e: skipped (no app files changed)", none)).toBeUndefined();
    expect(
      e2eStampProblem("e2e: e2e/a.spec.ts e2e/trail.spec.ts e2e/v.spec.ts on desktop; trail released: e2e/trail.spec.ts on desktop, mobile; 1 load-dependent", trail),
    ).toBeUndefined();
  });

  it("refuses the old stamp that left every spec to CI, and a stamp with no e2e line", () => {
    expect(e2eStampProblem("e2e: skipped (CI runs every spec)", every)).toMatch(/no longer runs them/);
    expect(e2eStampProblem(undefined, none)).toMatch(/predates the e2e step/);
  });

  it("refuses a stamp without a spec, or the trail run, that the branch selects", () => {
    expect(e2eStampProblem("e2e: skipped (no app files changed)", every)).toMatch(/2 e2e spec/);
    expect(e2eStampProblem("e2e: e2e/a.spec.ts on desktop", every)).toMatch(/e2e\/b\.spec\.ts/);
    expect(e2eStampProblem("e2e: e2e/a.spec.ts e2e/trail.spec.ts e2e/v.spec.ts on desktop", trail)).toMatch(/trail released/);
  });
});
