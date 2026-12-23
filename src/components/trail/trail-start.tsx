import { Suspense } from "react";
import { getSolvedPuzzleIds } from "@/lib/data/attempts";
import { getCurrentUser } from "@/lib/data/user";
import { londonDate } from "@/utils/london-time";
import { trailLanding } from "./trail-landing";
import { TrailStartButton } from "./trail-start-button";
import type { TrailSlot } from "./trail-step-states";

async function AccountStart() {
  const user = await getCurrentUser();
  const { slots } = await trailLanding(londonDate(new Date()));
  const ids = slots.flatMap((slot) => (slot.released ? [slot.id] : []));
  const solved = user ? await getSolvedPuzzleIds(ids) : null;
  return <TrailStartButton slots={slots} serverSolved={solved && [...solved]} />;
}

/** The landing's first screen: what this is and the way straight into the next clue. The default is in the server's HTML; a player's progress, or a midnight since that HTML was built, only rewords it. */
export function TrailStart({ slots }: { slots: TrailSlot[] }) {
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-3 text-center lg:-mb-6 lg:grid lg:w-auto lg:max-w-none lg:grid-cols-[auto_auto] lg:gap-x-8 lg:gap-y-0 lg:text-left">
      <p className="m-0 text-lg font-medium text-balance">
        A seven-clue Christmas mystery to solve, one clue a day.
      </p>
      <Suspense fallback={<TrailStartButton slots={slots} serverSolved={[]} />}>
        <AccountStart />
      </Suspense>
    </div>
  );
}
