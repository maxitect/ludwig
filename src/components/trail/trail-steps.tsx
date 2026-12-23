import { Suspense } from "react";
import { getSolvedPuzzleIds } from "@/lib/data/attempts";
import { CASE_CLOSED } from "@/lib/data/trail";
import { getCurrentUser } from "@/lib/data/user";
import { londonDate } from "@/utils/london-time";
import { trailLanding } from "./trail-landing";
import type { TrailSlot } from "./trail-step-states";
import { TrailStepList } from "./trail-step-list";

type StepsProps = {
  slots: TrailSlot[];
  facts: Readonly<Record<string, string>>;
};

async function AccountSteps() {
  const user = await getCurrentUser();
  const { slots, facts } = await trailLanding(londonDate(new Date()));
  const ids = slots.flatMap((slot) => (slot.released ? [slot.id] : []));
  const solved = user ? await getSolvedPuzzleIds(ids) : null;
  const last = slots.at(-1);
  const closed = Boolean(last?.released && solved?.has(last.id));
  return (
    <TrailStepList
      slots={slots}
      serverSolved={solved && [...solved]}
      facts={facts}
      closing={closed ? CASE_CLOSED : null}
    />
  );
}

/**
 * The step list is the same for everyone; only the solved marks, the case file and the closing depend on the player,
 * so they sit behind `<Suspense>`. The list that streams in is today's; `props` are the prerendered page's day, which
 * can be yesterday just after midnight.
 */
export function TrailSteps(props: StepsProps) {
  return (
    <Suspense
      fallback={<TrailStepList {...props} serverSolved={[]} closing={null} pending />}
    >
      <AccountSteps />
    </Suspense>
  );
}
