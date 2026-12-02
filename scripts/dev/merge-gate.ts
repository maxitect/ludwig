export type CheckRun = { name: string; status: string; conclusion: string | null };
export type GateVerdict = { state: "pending" | "pass" | "fail"; detail: string };

/**
 * Reads the PR head's `all-checks` run out of its check runs. A run GitHub has not created yet is
 * pending, not absent: the workflow creates its jobs one by one after the push.
 */
export function allChecksVerdict(runs: CheckRun[]): GateVerdict {
  const run = runs.find((r) => r.name === "all-checks");
  if (!run) return { state: "pending", detail: "all-checks has not been created yet" };
  if (run.status !== "completed") return { state: "pending", detail: `all-checks is ${run.status}` };
  if (run.conclusion === "success") return { state: "pass", detail: "all-checks succeeded" };
  return { state: "fail", detail: `all-checks finished as ${run.conclusion}` };
}
