import { cpus, loadavg } from "node:os";

/** Load per core above which a frame-pacing or frame-diff limit is measuring the machine, not the page. */
export const FRAME_LIMIT_BUSY = 1;
/** Above this a first WebGL frame takes longer than any test budget, and every scene spec times out. */
export const SCENE_BUSY = 1.5;

/**
 * Whether other jobs (an agent's gates, a build) hold the machine: the higher of the one- and five-minute load
 * averages, per core, is above `perCore`. The five-minute figure keeps a burst that has just ended from reading as
 * a quiet machine. Frame-limit specs call it after they have measured, so the load that spoiled the measurement is
 * the load that is read (the benchmark-and-skip rule of the `@perf` specs, T247).
 */
export function machineBusy(perCore = FRAME_LIMIT_BUSY) {
  const [minute, five] = loadavg();
  return Math.max(minute, five) > cpus().length * perCore;
}
