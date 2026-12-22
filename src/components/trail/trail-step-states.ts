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

const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh"];

/** The last slot's `opens` already starts with "on". */
function nextClueLine(slot: TrailSlot | undefined, count: number) {
  if (!slot || slot.released || !slot.opens) return "The next clue is not out yet";
  const opens = slot.position === count ? slot.opens : `on ${slot.opens}`;
  return `The ${ORDINALS[slot.position - 1]} clue opens ${opens}`;
}

/**
 * The landing's one action: the open clue, or the part of the case file that has what is left. With every released
 * clue solved there is none, and `href` is null: `label` then says when the next one opens. `first` marks a visitor
 * who has yet to start clue 1; `started` is whether this browser holds progress on any step.
 */
export function trailAction(
  slots: TrailSlot[],
  solved: ReadonlySet<string>,
  started = false,
) {
  if (!slots[0]?.released) {
    return { label: "See when it starts", href: "#notice-heading", first: false };
  }
  const states = trailStepStates(slots, solved);
  if (states.at(-1) === "solved") {
    return { label: "Read your closed case", href: "#case-file-end", first: false };
  }
  const next = slots[states.indexOf("open")];
  if (!next?.released) {
    const unreleased = slots[states.indexOf("unreleased")];
    return { label: nextClueLine(unreleased, slots.length), href: null, first: false };
  }
  return {
    label: `Play the ${ORDINALS[next.position - 1]} clue`,
    href: next.href,
    first: !started && solved.size === 0,
  };
}
