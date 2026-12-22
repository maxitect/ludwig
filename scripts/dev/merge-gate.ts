export type CheckRun = { name: string; status: string; conclusion: string | null };
export type GateVerdict = { state: "pending" | "pass" | "fail"; detail: string };

/**
 * Reads the PR head's `all-checks` run out of its check runs. A run GitHub has not created yet is
 * pending, not absent: the workflow creates its jobs one by one after the push.
 */
export function allChecksVerdict(runs: CheckRun[]): GateVerdict {
  // A draft's skipped run stays on the commit after it is marked ready, beside the run that does count.
  const all = runs.filter((r) => r.name === "all-checks");
  const run = all.find((r) => r.conclusion !== "skipped") ?? all[0];
  if (!run) return { state: "pending", detail: "all-checks has not been created yet" };
  if (run.status !== "completed") return { state: "pending", detail: `all-checks is ${run.status}` };
  if (run.conclusion === "skipped") {
    return { state: "pending", detail: "all-checks was skipped (draft), so CI has not run" };
  }
  if (run.conclusion === "success") return { state: "pass", detail: "all-checks succeeded" };
  return { state: "fail", detail: `all-checks finished as ${run.conclusion}` };
}

/** Why a `gates.ok` stamp's e2e line does not clear a branch, or undefined when it does. */
export function e2eStampProblem(e2e: string | undefined): string | undefined {
  if (!e2e) return "gates.ok predates the e2e step: rerun pnpm ticket:gates";
  if (e2e.includes("skipped (CI runs every spec)")) {
    return "gates.ok skipped the e2e specs for CI, which no longer runs them: rerun pnpm ticket:gates";
  }
  return undefined;
}
