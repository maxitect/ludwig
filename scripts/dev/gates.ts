import { spawn } from "node:child_process";
import { openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { takeE2eLock } from "./e2e-lock";
import {
  currentBranch,
  fail,
  idFromBranch,
  openLog,
  pass,
  port,
  type Result,
  runSteps,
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
/** Half of a ten-core machine: every spec takes about six minutes and already loads all ten (T311). */
const workers = 5;

openLog(path.join(dir, "gates.log"));
rmSync(path.join(dir, "e2e-server.log"), { force: true });
rmSync(path.join(dir, "gates.ok"), { force: true });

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

/** Seeds, clears the rate limits and runs each Playwright invocation against the built app. Returns the flaky count in `out`. */
function playwright(runs: Playwright[], suite: string, onProjects: string[], extraEnv: Record<string, string> = {}): Result {
  const env = { ...process.env, ...extraEnv, VERCEL_ENV: "preview" };
  const prefix = Object.entries(extraEnv).map(([key, value]) => `${key}=${value} `).join("");
  const seeded = sh(`${prefix}pnpm db:seed`);
  if (!seeded.ok) return seeded;
  // Every sign-in from localhost shares one rate-limit bucket (5 per 15 min) that outlives a run.
  const { DATABASE_URL = "" } = parseEnv(readFileSync(path.join(root, ".env.local"), "utf8"));
  if (!URL.canParse(DATABASE_URL) || new URL(DATABASE_URL).hostname !== "localhost") {
    return fail(".env.local: DATABASE_URL must point at the local Postgres before the gates clear its rate limits");
  }
  const cleared = sh(`psql "${DATABASE_URL}" -qc "delete from rate_limit"`);
  if (!cleared.ok) return cleared;
  return withServer(env, (url) => {
    let flaky = 0;
    for (const [index, { specs, args }] of runs.entries()) {
      const run = sh(
        `${prefix}PLAYWRIGHT_BASE_URL=${url} VERCEL_ENV=preview VERCEL_AUTOMATION_BYPASS_SECRET= pnpm exec playwright test ${specs.join(" ")} ${onProjects.map((p) => `--project=${p}`).join(" ")} ${args} --workers=${workers} --reporter=line --output=${path.join(dir, "test-results", `${suite}-${index}`)} --pass-with-no-tests`,
      );
      if (!run.ok) return run;
      flaky += Number(/(\d+) flaky/.exec(run.out)?.[1] ?? 0);
    }
    return { ok: true, out: String(flaky) };
  });
}

/** The trail's specs skip until it is released, so they get a build and a seed with a past air date, as CI's `trail` target does. */
function trail(specs: string[]): Result {
  const released = { TRAIL_AIR_DATE: "2020-01-07" };
  console.log(`e2e: the change touches the trail, so its specs also run against a build with it released: ${specs.join(" ")}`);
  const built = sh(`TRAIL_AIR_DATE=${released.TRAIL_AIR_DATE} VERCEL_ENV=preview pnpm build`);
  if (!built.ok) return built;
  const run = playwright([{ specs, args: "--grep-invert=@visual" }], "trail", ["desktop", "mobile"], released);
  // Leave neither the released dates in the database nor a released build for a later `pnpm start` to serve.
  rmSync(path.join(root, ".next", "BUILD_ID"), { force: true });
  const restored = sh("pnpm db:seed");
  return run.ok && !restored.ok ? restored : run;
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
  const base = text("git merge-base origin/main HEAD");
  const selection = sh(`node scripts/ci-changes.mts ${base}`);
  if (!selection.ok) return selection;
  const value = (key: string) =>
    new RegExp(`^${key}=(.*)$`, "m").exec(selection.out)?.[1]?.trim() ?? "";
  const list = (key: string) => value(key).split(" ").filter(Boolean);
  const visual = list("visual_specs");
  const selected = value("e2e") === "true" ? list("e2e_specs") : [];
  const trailSpecs = list("e2e_trail_specs");
  const every = /^e2e runs every spec: (.*)$/m.exec(selection.out)?.[1];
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
  takeE2eLock();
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
  { name: "build", run: () => sh("pnpm build") },
  { name: "puzzles:verify", run: () => sh("pnpm puzzles:verify") },
  { name: "e2e", run: e2e },
  {
    name: "record",
    run: () => {
      writeFileSync(path.join(dir, "gates.ok"), `${workingTree()}\n${e2eStamp}\n`);
      return pass;
    },
  },
]);
