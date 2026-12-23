import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { londonDate, untilLondonMidnight } from "@/utils/london-time";

/**
 * London's date for a prerendered shell. The shell can outlive midnight (Vercel serves an expired page once more
 * while it rebuilds), so whatever depends on the day is rendered again at request time with the clock's date.
 */
export async function getShellDay() {
  "use cache";
  cacheTag("puzzles");
  cacheLife(untilLondonMidnight(new Date()));
  return londonDate(new Date());
}
