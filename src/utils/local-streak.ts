import { addDays, londonDate } from "./london-time";

type Solve = { completedAt?: number };

/**
 * Days in a row with a solve on this device, up to and including today (London), counted as an account counts them.
 * Worked out from the saved progress, never stored.
 */
export function localStreak(progress: Solve[], now: Date) {
  const days = new Set(
    progress.flatMap(({ completedAt }) =>
      completedAt === undefined ? [] : [londonDate(new Date(completedAt))],
    ),
  );
  let streak = 0;
  for (let day = londonDate(now); days.has(day); day = addDays(day, -1)) streak++;
  return streak;
}
