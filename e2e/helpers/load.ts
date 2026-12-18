import { cpus, loadavg } from "node:os";

/** Runnable threads per core above which another job (an agent's gates, a build) is competing for the machine. */
const BUSY_PER_CORE = 1.5;

/**
 * Whether the machine is too busy for a frame-pacing or frame-diff limit to mean anything. The test still runs
 * and records its measurements; it then skips its limits with this as the reason (the benchmark-and-skip rule of
 * the `@perf` specs, T247). Call it after the measurement, so the load that spoiled it is the load that is read.
 */
export function machineBusy() {
  return loadavg()[0] > cpus().length * BUSY_PER_CORE;
}
