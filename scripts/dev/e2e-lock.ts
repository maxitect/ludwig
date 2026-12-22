import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { mainCheckout, sh } from "./lib";

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/**
 * Lets one gate at a time run its e2e step across every worktree: parallel browser runs load the machine and
 * exhaust Postgres connections. Waits for the holder, takes over from a dead one, and releases on exit.
 */
export function takeE2eLock(file = path.join(mainCheckout(), ".verification", "e2e.lock")) {
  mkdirSync(path.dirname(file), { recursive: true });
  let waitingFor = "";
  for (;;) {
    try {
      writeFileSync(file, `${process.pid} ${process.cwd()}`, { flag: "wx" });
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    let holder: string;
    try {
      holder = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    const pid = Number(holder.split(" ")[0]);
    if (pid && !alive(pid)) {
      // A rename succeeds for one waiter only.
      try {
        renameSync(file, `${file}.${process.pid}`);
        rmSync(`${file}.${process.pid}`);
      } catch {
        // another waiter cleared it
      }
      continue;
    }
    if (holder !== waitingFor) console.log(`e2e: waiting for the gate run in ${holder.split(" ").slice(1).join(" ")} (pid ${pid})`);
    waitingFor = holder;
    sh("sleep 10");
  }
  process.on("exit", () => rmSync(file, { force: true }));
}
