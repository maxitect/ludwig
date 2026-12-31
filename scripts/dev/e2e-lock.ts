import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import type { Socket } from "node:net";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { mainCheckout, readIfExists } from "./lib";

/**
 * Lets one gate at a time past lint across every worktree: parallel tests, builds and browsers load the machine and
 * exhaust Postgres connections. `lockf` holds a kernel lock for as long as this process keeps its stdin open, so a
 * crash or a kill releases it and two gates can never hold it. The file names the last holder and is never deleted.
 */
export async function takeE2eLock(file = path.join(mainCheckout(), ".verification", "e2e.lock")) {
  mkdirSync(path.dirname(file), { recursive: true });
  const owner = `${process.cwd()} (pid ${process.pid}, ${randomUUID()})`;
  const holder = spawn("lockf", ["-k", file, "sh", "-c", 'printf %s "$1" > "$2"; exec cat', "sh", owner, file], {
    stdio: ["pipe", "ignore", "ignore"],
  });
  if (!holder.pid) throw new Error("e2e: could not run lockf, which holds the one-run-at-a-time lock");
  holder.unref();
  (holder.stdin as Socket).unref();
  let waitingFor = "";
  for (;;) {
    await sleep(200);
    const current = readIfExists(file) ?? "";
    if (current === owner) return;
    if (current && current !== waitingFor) console.log(`e2e: waiting for the gate run in ${current}`);
    waitingFor = current;
    await sleep(2_000);
  }
}
