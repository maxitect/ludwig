import {
  formatDay,
  LEAD_INS,
  stepReleaseDate,
  TRAIL_STEPS,
} from "@/config/trail";
import type { getTrailSteps } from "@/lib/data/trail";
import type { TrailSlot } from "./trail-step-states";

export type TrailStepRow = Awaited<ReturnType<typeof getTrailSteps>>[number];

/** The last step opens on the air date, which the page must not print while it is unconfirmed. */
const LAST_STEP_OPENS = "on the day the special airs";

/** Always `TRAIL_STEPS` slots, so the landing renders with no steps seeded. */
export function trailSlots(rows: TrailStepRow[]): TrailSlot[] {
  return Array.from({ length: TRAIL_STEPS }, (_, index) => {
    const position = index + 1;
    const row = rows.find((candidate) => candidate.position === position);
    if (!row?.released) {
      return {
        position,
        released: false,
        opens:
          position === TRAIL_STEPS
            ? LAST_STEP_OPENS
            : formatDay(row?.opens ?? stepReleaseDate(position)),
      };
    }
    return {
      position,
      released: true,
      id: row.id,
      title: row.title,
      href: `/puzzles/${row.typeKey}/${row.slug}`,
      leadIn: LEAD_INS[row.slug] ?? null,
    };
  });
}
