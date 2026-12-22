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

/**
 * The landing's one action: the next open clue, or the part of the case file that has what is left. `first` marks a
 * visitor who has yet to start clue 1; `started` is whether this browser holds progress on any step.
 */
export function trailAction(
  slots: TrailSlot[],
  solved: ReadonlySet<string>,
  started = false,
) {
  const fresh = !started && solved.size === 0;
  if (!slots[0]?.released) {
    return { label: "See when it starts", href: "#notice-heading", first: false };
  }
  const states = trailStepStates(slots, solved);
  if (states.at(-1) === "solved") {
    return { label: "Read your closed case", href: "#case-file-end", first: false };
  }
  const next = slots[states.indexOf("open")];
  if (!next?.released) {
    return { label: "See your case file", href: "#steps-heading", first: false };
  }
  return {
    label: fresh ? "Start with clue 1" : `Continue: clue ${next.position}`,
    href: next.href,
    first: fresh,
  };
}
