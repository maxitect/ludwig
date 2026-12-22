export type CheckRun = { name: string; status: string; conclusion: string | null };
export type GateVerdict = { state: "pending" | "pass" | "fail"; detail: string };

/**
 * Reads the PR head's `all-checks` run out of its check runs. A run GitHub has not created yet is
 * pending, not absent: the workflow creates its jobs one by one after the push.
 */
export function allChecksVerdict(runs: CheckRun[]): GateVerdict {
  // A re-run or a second run keeps the last run's green `all-checks` until it creates its own.
  const running = runs.find((r) => r.status !== "completed");
  if (running) return { state: "pending", detail: `${running.name} is ${running.status}` };
  // A draft's skipped run stays on the commit after it is marked ready, beside the run that does count.
  const all = runs.filter((r) => r.name === "all-checks");
  const run = all.find((r) => r.conclusion !== "skipped") ?? all[0];
  if (!run) return { state: "pending", detail: "all-checks has not been created yet" };
  if (run.conclusion === "skipped") {
    return { state: "pending", detail: "all-checks was skipped (draft), so CI has not run" };
  }
  if (run.conclusion === "success") return { state: "pass", detail: "all-checks succeeded" };
  return { state: "fail", detail: `all-checks finished as ${run.conclusion}` };
}

export type E2eSelection = { every: string | undefined; specs: string[]; visual: string[]; trail: string[] };

/** The e2e specs `scripts/ci-changes.mts` printed for a branch: its selection, the guarded @visual ones and the trail's. */
export function parseSelection(out: string): E2eSelection {
  const value = (key: string) => new RegExp(`^${key}=(.*)$`, "m").exec(out)?.[1]?.trim() ?? "";
  const list = (key: string) => value(key).split(" ").filter(Boolean);
  return {
    every: /^e2e runs every spec: (.*)$/m.exec(out)?.[1],
    specs: value("e2e") === "true" ? list("e2e_specs") : [],
    visual: list("visual_specs"),
    trail: list("e2e_trail_specs"),
  };
}

/** Why a `gates.ok` stamp's e2e line does not clear a branch that selects `needed`, or undefined when it does. */
export function e2eStampProblem(e2e: string | undefined, needed: E2eSelection): string | undefined {
  if (!e2e) return "gates.ok predates the e2e step: rerun pnpm ticket:gates";
  if (e2e.includes("skipped (CI runs every spec)")) {
    return "gates.ok skipped the e2e specs for CI, which no longer runs them: rerun pnpm ticket:gates";
  }
  const [main = "", trail = ""] = e2e.split("; trail released:").map((part) => part.split(" "));
  const missing = [
    ...[...needed.specs, ...needed.visual].filter((spec) => !main.includes(spec)),
    ...needed.trail.filter((spec) => !trail.includes(spec)).map((spec) => `${spec} (trail released)`),
  ];
  return missing.length
    ? `gates.ok does not list ${missing.length} e2e spec(s) the branch selects (${missing.slice(0, 3).join(", ")}): rerun pnpm ticket:gates`
    : undefined;
}
