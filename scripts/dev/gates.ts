import { appendFileSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import path from "node:path";
import { parseArgs, parseEnv } from "node:util";
import { takeE2eLock } from "./e2e-lock";
import { processGroups } from "./gate-process";
import { type E2eSelection, parseSelection } from "./merge-gate";
import {
  adminUrl,
  appendLog,
  currentBranch,
  fail,
  idFromBranch,
  openLog,
  pass,
  port,
  type Result,
  runSteps,
  type Step,
  selectionOutput,
  sh,
  topLevel,
  workingTree,
} from "./lib";
import { playwrightTimes, readReport, slowest, type Timed, vitestTimes } from "./slowest";

const root = topLevel();
const id = idFromBranch(currentBranch()) ?? "local";
const dir = path.join(root, ".verification", id);
const devPort = id === "local" ? 3099 : port(id);
const projects = ["desktop", "mobile", "iphone"];

const { values, positionals } = parseArgs({ options: { specs: { type: "boolean" } }, allowPositionals: true });
/** An implementer's run: only the named specs. It leaves `gates.narrow`, which `ticket:merge` never reads. */
const narrow = values.specs ? positionals.map((name) => `e2e/${path.basename(name, ".spec.ts")}.spec.ts`) : undefined;
/** Half of a ten-core machine for a full run: more do not make it faster on a machine others share (T341). */
const workers = narrow ? 2 : 5;
if (positionals.length && !narrow) {
  console.error("GATES FAIL: name the e2e specs after --specs");
  process.exit(1);
}
const unknown = narrow?.filter((spec) => !existsSync(path.join(root, spec)));
if (unknown?.length) {
  console.error(`GATES FAIL: no such spec: ${unknown.join(", ")}`);
  process.exit(1);
}

openLog(path.join(dir, "gates.log"));
rmSync(path.join(dir, "e2e-server.log"), { force: true });
for (const stamp of ["gates.ok", "gates.narrow"]) rmSync(path.join(dir, stamp), { force: true });

/** What the stamp names: code that changes while the gate waits for the lock or runs was not seen by every step. */
const startTree = workingTree();
let e2eStamp = "e2e: skipped (no app files changed)";

/**
 * What a gate that selects every spec keeps to on a quiet machine, and what its @visual batch may add. Measured by
 * T341 at 407 s for a shared-code change; a change that reruns all of Vitest and every @visual spec takes longer, and
 * is warned.
 */
const BUDGET_SECONDS = 480;
const VISUAL_BUDGET_SECONDS = 120;

const gateStarted = Date.now();
const notes: string[] = [];
const timed: Timed[] = [];
let ranVisual = false;
let waited = 0;

const groups = processGroups(path.join(dir, "gates.pgids"), root);
process.on("exit", groups.stopAll);
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => process.exit(1));
const { run } = groups;

async function waitForServer(url: string, seconds: number): Promise<boolean> {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    if (sh(`curl -s -o /dev/null --max-time 5 ${url}`).ok) return true;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

type Playwright = { specs: string[]; args: string };

/** Serves the built app on the ticket's port for the length of `during`, with `env` as its environment. */
async function withServer(env: NodeJS.ProcessEnv, during: (url: string) => Promise<Result>): Promise<Result> {
  if (sh(`lsof -tiTCP:${devPort} -sTCP:LISTEN`).out.trim()) {
    return fail(`port ${devPort} is already in use: stop that server first`);
  }
  const serverLog = path.join(dir, "e2e-server.log");
  const server = groups.start(`pnpm start --port ${devPort}`, env, (chunk) => appendFileSync(serverLog, chunk));
  try {
    const url = `http://localhost:${devPort}`;
    if (!(await waitForServer(url, 90))) return fail(`the app did not start on ${url} (see ${serverLog})`);
    return await during(url);
  } finally {
    server.stop();
    await server.done;
  }
}

const localEnv = () => parseEnv(readFileSync(path.join(root, ".env.local"), "utf8"));

/**
 * Points the environment at a database of the gate's own, made anew: the worktree's holds whatever was seeded by hand,
 * or left by a gate that was stopped, and the build prerenders from it.
 */
function freshDatabase(suffix: "gate" | "trail"): Result {
  const local = localEnv();
  for (const key of ["DATABASE_URL", "DATABASE_URL_UNPOOLED"]) {
    const url = new URL(local[key] ?? "");
    if (url.hostname !== "localhost") return fail(`.env.local: ${key} must point at the local Postgres`);
    url.pathname += `_${suffix}`;
    process.env[key] = url.toString();
  }
  const name = new URL(process.env.DATABASE_URL!).pathname.slice(1);
  for (const statement of [`drop database if exists ${name} with (force)`, `create database ${name}`]) {
    const result = sh(`psql "${adminUrl}" -c "${statement}"`);
    if (!result.ok) return result;
  }
  return pass;
}

/**
 * Seeds before building, because the build prerenders from the database: a stale one would be served to every spec.
 * `alongside` only reads that database, so it runs while the app builds.
 */
async function seededBuild(suffix: "gate" | "trail", alongside: string[] = []): Promise<Result> {
  const database = freshDatabase(suffix);
  if (!database.ok) return database;
  for (const command of ["pnpm db:migrate", "pnpm db:seed"]) {
    const result = await run(command);
    if (!result.ok) return result;
  }
  const results = await Promise.all(["pnpm build", ...alongside].map((command) => run(command)));
  return results.find((result) => !result.ok) ?? pass;
}

/** Clears the rate limits and runs each Playwright invocation against the built app. */
async function playwright(runs: Playwright[], suite: string, onProjects: string[]): Promise<Result> {
  // Every sign-in from localhost shares one rate-limit bucket (5 per 15 min) that outlives a run.
  const cleared = sh(`psql "${process.env.DATABASE_URL}" -qc "delete from rate_limit"`);
  if (!cleared.ok) return cleared;
  // No key, so no email leaves: outside production the owner's own address is still allowed.
  return withServer({ ...process.env, VERCEL_ENV: "preview", RESEND_API_KEY: "" }, async (url) => {
    for (const [index, { specs, args }] of runs.entries()) {
      const report = path.join(dir, `e2e-${suite}-${index}.json`);
      rmSync(report, { force: true });
      const result = await run(
        `pnpm exec playwright test ${specs.join(" ")} ${onProjects.map((p) => `--project=${p}`).join(" ")} ${args} --workers=${workers} --reporter=line,json --output=${path.join(dir, "test-results", `${suite}-${index}`)} --pass-with-no-tests`,
        {
          ...process.env,
          PLAYWRIGHT_BASE_URL: url,
          PLAYWRIGHT_JSON_OUTPUT_FILE: report,
          VERCEL_ENV: "preview",
          VERCEL_AUTOMATION_BYPASS_SECRET: "",
        },
      );
      const json = readReport<Parameters<typeof playwrightTimes>[0]>(report);
      if (json) timed.push(...playwrightTimes(json));
      if (!result.ok) return result;
    }
    return pass;
  });
}

/**
 * The second case's specs skip until it opens, so they get a build with past dates, as CI's `trail` target does. The
 * database is its own, so released dates never reach the one the next gate builds from.
 */
async function trail(specs: string[]): Promise<Result> {
  console.log(`e2e: the change touches the second case, so its specs also run against a build with it released: ${specs.join(" ")}`);
  const before = { ...process.env };
  // Neither build may reuse what the other prerendered.
  const dropBuild = () => rmSync(path.join(root, ".next"), { recursive: true, force: true });
  dropBuild();
  Object.assign(process.env, { TRAIL_AIR_DATE: "2020-01-07", SECOND_CASE_DATE: "2020-01-07", VERCEL_ENV: "preview" });
  try {
    const built = await seededBuild("trail");
    if (!built.ok) return built;
    // The jam's 3D specs are @visual and need it released, so this is the only build that can run them.
    const jam = specs.filter((spec) => spec.includes("desk-jam"));
    return await playwright(
      [{ specs, args: "--grep-invert=@visual" }, ...(jam.length ? [{ specs: jam, args: "--grep=@visual" }] : [])],
      "trail",
      ["desktop", "mobile"],
    );
  } finally {
    process.env = before;
    dropBuild();
  }
}

/**
 * Runs the branch's e2e specs against `pnpm start` on the ticket's port: the selection `ci-changes` makes, the
 * guarded @visual specs, and the trail specs on their own build. CI runs no e2e without the `full-ci` label.
 */
async function e2e(): Promise<Result> {
  if (sh("git status --porcelain -- . ':(exclude)docs' ':(exclude)*.md'").out.trim()) {
    return fail(
      "uncommitted code changes: commit them first, because the e2e selection reads the branch's commits",
    );
  }
  const selection = selectionOutput();
  if (!selection.ok) return selection;
  const selected = parseSelection(selection.out);
  if (!narrow) return runSpecs(selected);
  return runSpecs({
    every: undefined,
    specs: narrow,
    visual: [],
    trail: selected.trail.filter((spec) => narrow.includes(spec)),
  });
}

async function runSpecs({ every, specs: selected, visual, trail: trailSpecs }: E2eSelection): Promise<Result> {
  const specs = [...new Set([...selected, ...visual])];
  if (!specs.length) {
    e2eStamp = "e2e: skipped (no app files changed)";
    return pass;
  }
  // Every spec means CI's run of them, so only the guarded specs add their @visual tests.
  const runs = every
    ? [
        { specs: selected, args: "--grep-invert=@visual" },
        ...(visual.length ? [{ specs: visual, args: "--grep=@visual" }] : []),
      ]
    : [{ specs, args: "" }];
  if (every) console.log(`e2e: every spec runs here (${every}).`);
  if (visual.length) console.log(`e2e: the change touches what the @visual specs guard, so they run here: ${visual.join(" ")}`);
  ranVisual = visual.length > 0;
  const started = Date.now();
  const main = await playwright(runs, "specs", projects);
  if (!main.ok) return main;
  const released = trailSpecs.length ? await trail(trailSpecs) : pass;
  if (!released.ok) return released;
  console.log(`e2e: ran in ${Math.round((Date.now() - started) / 1000)}s`);
  e2eStamp = [
    `e2e: ${every ? `every spec (${selected.length}): ` : ""}${specs.join(" ")} on ${projects.join(", ")}`,
    trailSpecs.length ? `; trail released: ${trailSpecs.join(" ")} on desktop, mobile` : "",
  ].join("");
  return pass;
}

const vitestReport = path.join(dir, "vitest.json");

async function test(): Promise<Result> {
  rmSync(vitestReport, { force: true });
  const changed = await run(
    `pnpm test --changed origin/main --passWithNoTests --reporter=default --reporter=json --outputFile=${vitestReport}`,
  );
  const report = readReport<Parameters<typeof vitestTimes>[0]>(vitestReport);
  if (report) timed.push(...vitestTimes(report, root));
  return changed.ok ? run("pnpm test:tree") : changed;
}

/** The gate's time and its ten slowest tests, with a warning when it is over budget. */
function summary(): Result {
  const seconds = Math.round((Date.now() - gateStarted - waited) / 1000);
  notes.push(`steps: ${stepTimes.join(", ")}`);
  const budget = BUDGET_SECONDS + (ranVisual ? VISUAL_BUDGET_SECONDS : 0);
  if (timed.length) notes.push(`ten slowest tests:\n${slowest(timed)}`);
  /** A named run is no measure of the suite, and time spent waiting for another gate is not this one's. */
  if (!narrow && seconds > budget) {
    notes.push(`WARNING: the gate took ${seconds}s, over its ${budget}s budget (SPEC §8.2), load ${loadavg()[0]!.toFixed(1)}`);
  }
  appendLog(`${notes.join("\n")}\n`);
  return pass;
}

const stepTimes: string[] = [];
const steps: Step[] = [
  {
    name: "typecheck and lint",
    run: async () => {
      const results = await Promise.all([run("pnpm typecheck"), run("pnpm lint")]);
      return results.find((result) => !result.ok) ?? pass;
    },
  },
  {
    name: "lock",
    run: async () => {
      const asked = Date.now();
      await takeE2eLock();
      waited = Date.now() - asked;
      groups.reap();
      return pass;
    },
  },
  { name: "test", run: test },
  { name: "build and puzzles:verify", run: () => seededBuild("gate", ["pnpm puzzles:verify"]) },
  { name: "e2e", run: e2e },
  {
    name: "record",
    run: () => {
      writeFileSync(path.join(dir, narrow ? "gates.narrow" : "gates.ok"), `${startTree}\n${e2eStamp}\n`);
      return pass;
    },
  },
  { name: "summary", run: summary },
];

runSteps(
  "GATES",
  steps.map(({ name, run: step }) => ({
    name,
    run: async () => {
      const started = Date.now();
      const result = await step();
      stepTimes.push(`${name} ${Math.round((Date.now() - started) / 1000)}s`);
      return result;
    },
  })),
  notes,
);
