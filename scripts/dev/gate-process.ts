import { type ChildProcess, spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { appendLog, type Result, sh } from "./lib";

/**
 * The gate's long commands, each in a process group of its own, so a gate that is stopped takes its Vitest, build,
 * server and browsers with it. The groups are also written down: a gate killed outright leaves them for the next one.
 */
export function processGroups(file: string, root: string) {
  const live = new Set<number>();
  const record = () => writeFileSync(file, [...live].join("\n"));
  const kill = (group: number) => {
    try {
      process.kill(-group, "SIGTERM");
    } catch {
      // already gone
    }
  };

  /** Only a group that still runs from this worktree: a recorded id can be some other program's by now. */
  function reap() {
    let recorded: string;
    try {
      recorded = readFileSync(file, "utf8");
    } catch {
      return;
    }
    for (const group of recorded.split("\n").map(Number).filter(Boolean)) {
      if (sh(`lsof -a -g ${group} -d cwd -Fn`).out.split("\n").includes(`n${root}`)) kill(group);
    }
  }

  function start(command: string, env: NodeJS.ProcessEnv = process.env, onOutput?: (chunk: string) => void) {
    const child: ChildProcess = spawn(command, { shell: true, detached: true, env, stdio: ["ignore", "pipe", "pipe"] });
    live.add(child.pid!);
    record();
    let out = "";
    for (const stream of [child.stdout!, child.stderr!]) {
      stream.setEncoding("utf8").on("data", (chunk: string) => {
        out += chunk;
        onOutput?.(chunk);
      });
    }
    const done = new Promise<Result>((resolve) => {
      child.on("close", (code) => {
        live.delete(child.pid!);
        record();
        resolve({ ok: code === 0, out });
      });
    });
    return { done, stop: () => kill(child.pid!) };
  }

  /** Runs a command to its end and puts its output in the gate's log. */
  async function run(command: string, env?: NodeJS.ProcessEnv): Promise<Result> {
    const result = await start(command, env).done;
    appendLog(`$ ${command}\n${result.out}\n`);
    return result;
  }

  return { reap, start, run, stopAll: () => live.forEach(kill) };
}
