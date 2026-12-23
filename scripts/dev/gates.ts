import { spawn } from "node:child_process";
import { existsSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs, parseEnv } from "node:util";
import { takeE2eLock } from "./e2e-lock";
import { type E2eSelection, parseSelection } from "./merge-gate";
import {
  adminUrl,
  currentBranch,
  fail,
  idFromBranch,
  openLog,
  pass,
  port,
  type Result,
  runSteps,
  selectionOutput,
  sh,
  text,
  topLevel,
  workingTree,
} from "./lib";

const root = topLevel();
const id = idFromBranch(currentBranch()) ?? "local";
const dir = path.join(root, ".verification", id);
const devPort = id === "local" ? 3099 : port(id);
const projects = ["desktop", "mobile", "iphone"];

const { values, positionals } = parseArgs({ options: { specs: { type: "boolean" } }, allowPositionals: true });
/** An implementer's run: only the named specs. It leaves `gates.narrow`, which `ticket:merge` never reads. */
const narrow = values.specs ? positionals.map((name) => `e2e/${path.basename(name, ".spec.ts")}.spec.ts`) : undefined;
/** Half of a ten-core machine for a full run: every spec takes about six minutes and already loads all ten (T311). */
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

let e2eStamp = "e2e: skipped (no app files changed)";

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => process.exit(1));

function waitForServer(url: string, seconds: number): boolean {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    if (sh(`curl -s -o /dev/null --max-time 5 ${url}`).ok) return true;
    sh("sleep 1");
  }
  return false;
}

type Playwright = { specs: string[]; args: string };

/** Serves the built app on the ticket's port for the length of `run`, with `env` as its environment. */
function withServer(env: NodeJS.ProcessEnv, run: (url: string) => Result): Result {
  if (sh(`lsof -tiTCP:${devPort} -sTCP:LISTEN`).out.trim()) {
    return fail(`port ${devPort} is already in use: stop that server first`);
  }
  const serverLog = path.join(dir, "e2e-server.log");
  const log = openSync(serverLog, "a");
  const server = spawn("pnpm", ["start", "--port", String(devPort)], {
    detached: true,
    stdio: ["ignore", log, log],
    env,
  });
  const stop = () => {
    try {
      process.kill(-server.pid!, "SIGTERM");
    } catch {
      // already stopped
    }
    sh(`lsof -tiTCP:${devPort} -sTCP:LISTEN | xargs kill`);
    process.off("exit", stop);
  };
  process.on("exit", stop);
  try {
    const url = `http://localhost:${devPort}`;
    if (!waitForServer(url, 90)) return fail(`the app did not start on ${url} (see ${serverLog})`);
    return run(url);
  } finally {
    stop();
  }
}

const localEnv = () => parseEnv(readFileSync(path.join(root, ".env.local"), "utf8"));

/** Seeds before building, because the build prerenders from the database: a stale one would be served to every spec. */
function seededBuild(): Result {
  for (const command of ["pnpm db:migrate", "pnpm db:seed", "pnpm build"]) {
    const result = sh(command);
    if (!result.ok) return result;
  }
  return pass;
}

/** Clears the rate limits and runs each Playwright invocation against the built app. Returns the flaky count in `out`. */
function playwright(runs: Playwright[], suite: string, onProjects: string[]): Result {
  // Every sign-in from localhost shares one rate-limit bucket (5 per 15 min) that outlives a run.
  const DATABASE_URL = process.env.DATABASE_URL ?? localEnv().DATABASE_URL ?? "";
  if (!URL.canParse(DATABASE_URL) || new URL(DATABASE_URL).hostname !== "localhost") {
    return fail(".env.local: DATABASE_URL must point at the local Postgres before the gates clear its rate limits");
  }
  const cleared = sh(`psql "${DATABASE_URL}" -qc "delete from rate_limit"`);
  if (!cleared.ok) return cleared;
  // No key, so no email leaves: outside production the owner's own address is still allowed.
  return withServer({ ...process.env, VERCEL_ENV: "preview", RESEND_API_KEY: "" }, (url) => {
    let flaky = 0;
    for (const [index, { specs, args }] of runs.entries()) {
      const run = sh(
        `PLAYWRIGHT_BASE_URL=${url} VERCEL_ENV=preview VERCEL_AUTOMATION_BYPASS_SECRET= pnpm exec playwright test ${specs.join(" ")} ${onProjects.map((p) => `--project=${p}`).join(" ")} ${args} --workers=${workers} --reporter=line --output=${path.join(dir, "test-results", `${suite}-${index}`)} --pass-with-no-tests`,
      );
      if (!run.ok) return run;
      flaky += Number(/(\d+) flaky/.exec(run.out)?.[1] ?? 0);
    }
    return { ok: true, out: String(flaky) };
  });
}

/**
 * The trail's and the second case's specs skip until released, so they get a build with past dates, as CI's `trail` target
 * does. The database is its own, so released dates never reach the worktree's, which the next gate builds from.
 */
function trail(specs: string[]): Result {
  console.log(`e2e: the change touches the trail or the second case, so their specs also run against a build with it released: ${specs.join(" ")}`);
  const local = localEnv();
  const released: Record<string, string> = { TRAIL_AIR_DATE: "2020-01-07", SECOND_CASE_DATE: "2020-01-07", VERCEL_ENV: "preview" };
  for (const key of ["DATABASE_URL", "DATABASE_URL_UNPOOLED"]) {
    const url = new URL(local[key] ?? "");
    if (url.hostname !== "localhost") return fail(`.env.local: ${key} must point at the local Postgres`);
    url.pathname += "_trail";
    released[key] = url.toString();
  }
  const name = new URL(released.DATABASE_URL!).pathname.slice(1);
  if (text(`psql "${adminUrl}" -tAc "select 1 from pg_database where datname = '${name}'"`) !== "1") {
    const created = sh(`psql "${adminUrl}" -c "create database ${name}"`);
    if (!created.ok) return created;
  }
  const before = { ...process.env };
  // Neither build may reuse what the other prerendered.
  const dropBuild = () => rmSync(path.join(root, ".next"), { recursive: true, force: true });
  dropBuild();
  Object.assign(process.env, released);
  try {
    const built = seededBuild();
    if (!built.ok) return built;
    // The jam's 3D specs are @visual and need it released, so this is the only build that can run them.
    const jam = specs.filter((spec) => spec.includes("desk-jam"));
    return playwright(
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
function e2e(): Result {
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

function runSpecs({ every, specs: selected, visual, trail: trailSpecs }: E2eSelection): Result {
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
  // A few named specs on two workers may run beside a full gate; waiting for it would cost more than they do.
  if (!narrow) takeE2eLock();
  const started = Date.now();
  const main = playwright(runs, "specs", projects);
  if (!main.ok) return main;
  const released = trailSpecs.length ? trail(trailSpecs) : { ok: true, out: "0" };
  if (!released.ok) return released;
  const flaky = Number(main.out) + Number(released.out);
  console.log(`e2e: ran in ${Math.round((Date.now() - started) / 1000)}s`);
  e2eStamp = [
    `e2e: ${every ? `every spec (${selected.length}): ` : ""}${specs.join(" ")} on ${projects.join(", ")}`,
    trailSpecs.length ? `; trail released: ${trailSpecs.join(" ")} on desktop, mobile` : "",
    flaky ? `; ${flaky} load-dependent @visual test(s) passed on their one retry` : "",
  ].join("");
  return pass;
}

runSteps("GATES", [
  { name: "typecheck", run: () => sh("pnpm typecheck") },
  { name: "lint", run: () => sh("pnpm lint") },
  { name: "test", run: () => sh("pnpm test --changed origin/main --passWithNoTests && pnpm test:tree") },
  { name: "build", run: seededBuild },
  { name: "puzzles:verify", run: () => sh("pnpm puzzles:verify") },
  { name: "e2e", run: e2e },
  {
    name: "record",
    run: () => {
      writeFileSync(path.join(dir, narrow ? "gates.narrow" : "gates.ok"), `${workingTree()}\n${e2eStamp}\n`);
      return pass;
    },
  },
]);
