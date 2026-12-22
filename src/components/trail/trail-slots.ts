import {
  formatDay,
  LEAD_INS,
  stepReleaseDate,
  TRAIL_STEPS,
} from "@/config/trail";
import type { getTrailSteps } from "@/lib/data/trail";
import type { TrailSlot } from "./trail-step-states";

export type TrailStepRow = Awaited<ReturnType<typeof getTrailSteps>>[number];

/** The last step's line names its day by the occasion; its envelope's postmark gives the date. */
const LAST_STEP_OPENS = "on the day the special airs";

/** The released step after `slug`, for the solve page's next-step link; `rows` come in position order. */
export function nextTrailStep(rows: TrailStepRow[], slug: string) {
  const own = rows.find((row) => row.slug === slug);
  if (!own) return null;
  return rows.find((row) => row.released && row.position > own.position) ?? null;
}

/** Always `TRAIL_STEPS` slots, so the landing renders with no steps seeded. An unreleased step whose date has passed (a preview with a past air date and the step not built) has `opens: null`. */
export function trailSlots(
  rows: TrailStepRow[],
  today: string,
): TrailSlot[] {
  return Array.from({ length: TRAIL_STEPS }, (_, index) => {
    const position = index + 1;
    const row = rows.find((candidate) => candidate.position === position);
    const date = row?.opens ?? stepReleaseDate(position);
    const postmark = formatDay(date);
    if (!row?.released) {
      if (position === TRAIL_STEPS) {
        return { position, postmark, released: false, opens: LAST_STEP_OPENS };
      }
      return {
        position,
        postmark,
        released: false,
        opens: date > today ? postmark : null,
      };
    }
    return {
      position,
      postmark,
      released: true,
      id: row.id,
      title: row.title,
      href: `/puzzles/${row.typeKey}/${row.slug}`,
      leadIn: LEAD_INS[row.slug] ?? null,
    };
  });
}
