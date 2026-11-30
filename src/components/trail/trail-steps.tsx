import { Suspense } from "react";
import { getSolvedPuzzleIds } from "@/lib/data/attempts";
import { getCurrentUser } from "@/lib/data/user";
import type { TrailSlot } from "./trail-step-states";
import { TrailStepList } from "./trail-step-list";

async function AccountSteps({ slots }: { slots: TrailSlot[] }) {
  const user = await getCurrentUser();
  const ids = slots.flatMap((slot) => (slot.released ? [slot.id] : []));
  const solved = user ? [...(await getSolvedPuzzleIds(ids))] : null;
  return <TrailStepList slots={slots} serverSolved={solved} />;
}

/** The step list is the same for everyone; only the solved marks depend on the player, so they sit behind `<Suspense>`. */
export function TrailSteps({ slots }: { slots: TrailSlot[] }) {
  return (
    <Suspense fallback={<TrailStepList slots={slots} serverSolved={[]} />}>
      <AccountSteps slots={slots} />
    </Suspense>
  );
}
