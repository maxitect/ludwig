import {
  formatDay,
  LEAD_INS,
  stepReleaseDate,
  TRAIL_STEPS,
} from "@/config/trail";

export type TrailStepRow = {
  id: string;
  typeKey: string;
  slug: string;
  title: string;
  position: number;
  opens: string | null;
  released: boolean;
};

/** An unreleased slot carries no title, id or link, so none of them reach the client. */
export type TrailSlot =
  | { position: number; released: false; opens: string }
  | {
      position: number;
      released: true;
      id: string;
      title: string;
      href: string;
      leadIn: string | null;
    };

export type TrailStepState = "unreleased" | "locked" | "open" | "solved";

/** Always `TRAIL_STEPS` slots, so the landing renders with no steps seeded. */
export function trailSlots(rows: TrailStepRow[]): TrailSlot[] {
  return Array.from({ length: TRAIL_STEPS }, (_, index) => {
    const position = index + 1;
    const row = rows.find((candidate) => candidate.position === position);
    if (!row?.released) {
      return {
        position,
        released: false,
        opens: formatDay(row?.opens ?? stepReleaseDate(position)),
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

/** The soft lock: a released step is open once the step before it is solved, and step 1 always is. */
export function trailStepStates(
  slots: TrailSlot[],
  solved: ReadonlySet<string>,
): TrailStepState[] {
  return slots.map((slot, index) => {
    if (!slot.released) return "unreleased";
    if (solved.has(slot.id)) return "solved";
    const before = slots[index - 1];
    if (before === undefined) return "open";
    return before.released && solved.has(before.id) ? "open" : "locked";
  });
}
