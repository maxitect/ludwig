/** An unreleased slot carries no title, id or link, so none of them reach the client. `postmark` is the step's release day ("20 December"), stamped on its envelope. */
export type TrailSlot =
  | { position: number; postmark: string; released: false; opens: string | null }
  | {
      position: number;
      postmark: string;
      released: true;
      id: string;
      title: string;
      href: string;
      leadIn: string | null;
    };

export type TrailStepState = "unreleased" | "locked" | "open" | "solved";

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
