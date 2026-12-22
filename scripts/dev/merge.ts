import { spawnSync } from "node:child_process";
import path from "node:path";
import {
  codeUnchangedSince,
  currentBranch,
  die,
  fail,
  mainCheckout,
  normaliseId,
  openLog,
  pass,
  prsForTicket,
  readStamp,
  type Result,
  runSteps,
  sh,
  text,
  worktrees,
} from "./lib";
import { allChecksVerdict, e2eStampProblem, type GateVerdict } from "./merge-gate";
import { sweep } from "./sweep";

const id = normaliseId(process.argv[2]);
const root = mainCheckout();
process.chdir(root);
if (currentBranch() !== "main") die("MERGE", "the main checkout is not on main");

const pr = prsForTicket(id).find((p) => p.state === "OPEN");
if (!pr) die("MERGE", `no open PR for ${id}`);
const branch = pr.headRefName;
const remote = `origin/${branch}`;
const notes: string[] = [];

const migrationPaths = ["drizzle/"];
const seedPaths = ["drizzle/", "content/"];
const prodPaths = [
  "drizzle/",
  "content/",
  "src/lib/auth",
  "src/proxy.ts",
  "src/env",
  "next.config.ts",
  "vercel.json",
  "package.json",
  ".github/",
];

let prFiles: string[] = [];
let unpushedDocs: string[] = [];
let checkedSha = "";
const touches = (prefixes: string[], files = prFiles) =>
  files.filter((f) => prefixes.some((p) => f.startsWith(p)));

function changedFiles(from: string, to: string): string[] {
  return text(`git diff --name-only ${from} ${to}`).split("\n").filter(Boolean);
}

function reviewVerdict(): Result {
  const local = text(`git branch --list "${branch}"`) ? branch : remote;
  const report = sh(`git show "${local}:docs/tickets/reports/${id}.md"`);
  if (!report.ok) return fail(`no report for ${id} on ${local}`);
  return /^Verdict:\s*ALL CLEAR/m.test(report.out)
    ? pass
    : fail("report has no `Verdict: ALL CLEAR`: the reviewer has not cleared it");
}

function gatesStamp(): Result {
  const tree = worktrees(root).find((w) => w.branch === branch)?.path;
  if (!tree) {
    return fail(`no worktree for ${branch}, so no gates.ok: CI runs no tests, so add the worktree and run pnpm ticket:gates`);
  }
  const stamp = readStamp(id, tree);
  if (!stamp) return fail(`no gates.ok in ${tree}: run pnpm ticket:gates`);
  if (!codeUnchangedSince(stamp.tree, tree)) return fail(`code changed since gates.ok in ${tree}: rerun pnpm ticket:gates`);
  const problem = e2eStampProblem(stamp.e2e);
  return problem ? fail(problem) : pass;
}

function readyForReview(): Result {
  return text(`gh pr view ${pr!.number} --json isDraft --jq .isDraft`) === "false"
    ? pass
    : fail(`#${pr!.number} is a draft, so CI has not run: gh pr ready ${pr!.number}`);
}

function noAttribution(): Result {
  const body = text(`gh pr view ${pr!.number} --json body --jq .body`);
  return /Generated with \[?Claude|Co-Authored-By: Claude/i.test(body)
    ? fail("PR description carries AI attribution: remove it (gh pr edit --body-file)")
    : pass;
}

function unpushedDocsOnly(): Result {
  if (!text(`git branch --list "${branch}"`)) return pass;
  const unpushed = changedFiles(remote, branch);
  const code = unpushed.filter((f) => !f.startsWith("docs/") && !f.endsWith(".md"));
  if (code.length) return fail(`unpushed code on ${branch}: ${code.join(", ")}`);
  unpushedDocs = unpushed;
  return pass;
}

function upToDate(): Result {
  const base = text(`git merge-base origin/main ${remote}`);
  prFiles = changedFiles(base, remote);
  const mainFiles = changedFiles(base, "origin/main");
  if (touches(migrationPaths, mainFiles).length && touches(migrationPaths).length) {
    return fail("main gained a migration since this branch: rebase, run gates, push");
  }
  const overlap = prFiles.filter((f) => mainFiles.includes(f));
  if (overlap.length) return rebaseOntoMain(overlap);
  return pass;
}

function rebaseOntoMain(overlap: string[]): Result {
  const manual = `main changed files this PR touches: ${overlap.join(", ")}`;
  const tree = worktrees(root).find((w) => w.branch === branch)?.path;
  if (!tree) return fail(`${manual}. No worktree for ${branch}: rebase, run gates, push`);
  if (text("git status --porcelain", tree)) return fail(`${manual}. ${tree} has uncommitted changes`);
  if (!sh("git rebase origin/main", tree).ok) {
    sh("git rebase --abort", tree);
    return fail(`${manual}. Rebase conflicts: resolve in ${tree}, run gates, push`);
  }
  const gates = sh("pnpm -s ticket:gates", tree);
  if (!gates.ok) return fail(`${manual}. Gates fail after rebase in ${tree}:\n${gates.out}`);
  const push = sh(`git push --force-with-lease origin "${branch}"`, tree);
  if (!push.ok) return push;
  notes.push(`rebased ${branch} onto main, gates passed, pushed`);
  unpushedDocs = [];
  sh("git fetch origin --prune");
  prFiles = changedFiles(text(`git merge-base origin/main ${remote}`), remote);
  spawnSync("sleep", ["20"]);
  return pass;
}

function mergeable(): Result {
  for (let attempt = 0; attempt < 5; attempt++) {
    const state = text(`gh pr view ${pr!.number} --json mergeable --jq .mergeable`);
    if (state === "MERGEABLE") return pass;
    if (state === "CONFLICTING") return fail("PR conflicts with main: rebase needed");
    spawnSync("sleep", ["5"]);
  }
  return fail("GitHub has not computed mergeability; retry shortly");
}

function checksGreen(): Result {
  const deadline = Date.now() + 45 * 60 * 1000;
  for (;;) {
    const sha = text(`gh pr view ${pr!.number} --json headRefOid --jq .headRefOid`);
    const runs = sh(
      `gh api "repos/{owner}/{repo}/commits/${sha}/check-runs?filter=latest&per_page=100" --jq '[.check_runs[] | {name, status, conclusion}]'`,
    );
    const verdict: GateVerdict = runs.ok
      ? allChecksVerdict(JSON.parse(runs.out))
      : { state: "pending", detail: `could not read the check runs of ${sha.slice(0, 7)}` };
    if (verdict.state === "pass") {
      checkedSha = sha;
      return pass;
    }
    if (verdict.state === "fail") return fail(`${verdict.detail} on ${sha.slice(0, 7)}: fix or rerun`);
    if (Date.now() > deadline) return fail(`${verdict.detail} after 45 minutes; rerun later`);
    spawnSync("sleep", ["30"]);
  }
}

function squashMerge(): Result {
  const subject = `${pr!.title} (#${pr!.number})`;
  const res = spawnSync(
    "gh",
    [
      "pr",
      "merge",
      String(pr!.number),
      "--squash",
      "--match-head-commit",
      checkedSha,
      "--subject",
      subject,
      "--body",
      "",
    ],
    { encoding: "utf8" },
  );
  if (res.status !== 0) return fail(`${res.stdout}${res.stderr}`);
  sh(`git push origin --delete "${branch}"`);
  return pass;
}

function syncMain(): Result {
  const pull = sh("git pull --ff-only origin main");
  if (!pull.ok) return pull;
  const install = sh("pnpm install --frozen-lockfile");
  if (!install.ok || !touches(seedPaths).length) return install;
  notes.push("migrated and seeded local database");
  return sh("pnpm db:migrate && pnpm db:seed");
}

function carryUnpushedDocs(): Result {
  if (!unpushedDocs.length) return pass;
  const res = sh(`git checkout "${branch}" -- ${unpushedDocs.map((f) => `"${f}"`).join(" ")}`);
  if (res.ok) notes.push(`staged unpushed reviewer docs on main: ${unpushedDocs.join(", ")}`);
  return res;
}

function overlappingPrs() {
  const open: { number: number; headRefName: string }[] = JSON.parse(
    text(`gh pr list --state open --json number,headRefName`) || "[]",
  );
  const hadMigration = touches(migrationPaths).length > 0;
  for (const other of open) {
    const files = text(`gh pr view ${other.number} --json files --jq '.files[].path'`)
      .split("\n")
      .filter(Boolean);
    const shared = files.filter((f) => prFiles.includes(f));
    const migration = hadMigration && touches(migrationPaths, files).length > 0;
    if (shared.length || migration) {
      const why = migration ? "main gained a migration" : `shares ${shared.join(", ")}`;
      notes.push(`notify ${other.headRefName} (#${other.number}): ${why}; rebase before its push`);
    }
  }
}

openLog(path.join(root, ".verification", id, "merge.log"));
sh("git fetch origin --prune");

runSteps(
  "MERGE",
  [
    { name: "review verdict", run: reviewVerdict },
    { name: "ready for review", run: readyForReview },
    { name: "gates stamp", run: gatesStamp },
    { name: "no AI attribution", run: noAttribution },
    { name: "no unpushed code", run: unpushedDocsOnly },
    { name: "up to date with main", run: upToDate },
    { name: "mergeable", run: mergeable },
    { name: "checks", run: checksGreen },
    { name: `squash-merge #${pr.number}`, run: squashMerge },
    { name: "sync main", run: syncMain },
    { name: "carry unpushed docs", run: carryUnpushedDocs },
    {
      name: "cleanup",
      run: () => {
        notes.push(...sweep());
        overlappingPrs();
        const prod = touches(prodPaths);
        if (prod.length) {
          notes.push(`check production build and runtime logs (touches ${prod.slice(0, 5).join(", ")})`);
        }
        return pass;
      },
    },
  ],
  notes,
);
