import "server-only";
import { getTrailFacts, getTrailSteps } from "@/lib/data/trail";
import { trailSlots } from "./trail-slots";

/** What the landing shows on the London day `today`: its seven slots and the released steps' facts. */
export async function trailLanding(today: string) {
  const [steps, allFacts] = await Promise.all([
    getTrailSteps(today),
    getTrailFacts(),
  ]);
  const slots = trailSlots(steps, today);
  const facts = Object.fromEntries(
    slots.flatMap((slot) =>
      slot.released && allFacts[slot.id]
        ? [[slot.id, allFacts[slot.id]]]
        : [],
    ),
  );
  return { slots, facts };
}
