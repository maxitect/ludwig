import { cpus, loadavg } from "node:os";

/** Runnable threads per core above which a frame-pacing or frame-diff limit is measuring the machine, not the page. */
export const FRAME_LIMIT_BUSY = 1.5;
/** Above this a first WebGL frame takes longer than any test budget, and every scene spec times out. */
export const SCENE_BUSY = 2;

/**
 * Whether other jobs (an agent's gates, a build) hold the machine: the one-minute load average per core is above
 * `perCore`. Frame-limit specs call it after they have measured, so the load that spoiled the measurement is the
 * load that is read (the benchmark-and-skip rule of the `@perf` specs, T247).
 */
export function machineBusy(perCore = FRAME_LIMIT_BUSY) {
  return loadavg()[0] > cpus().length * perCore;
}
