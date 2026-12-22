import { Suspense } from "react";
import { getSolvedPuzzleIds } from "@/lib/data/attempts";
import { CASE_CLOSED } from "@/lib/data/trail";
import { getCurrentUser } from "@/lib/data/user";
import type { TrailSlot } from "./trail-step-states";
import { TrailStepList } from "./trail-step-list";

type StepsProps = {
  slots: TrailSlot[];
  facts: Readonly<Record<string, string>>;
};

async function AccountSteps({ slots, facts }: StepsProps) {
  const user = await getCurrentUser();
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

/** The step list is the same for everyone; only the solved marks, the case file and the closing depend on the player, so they sit behind `<Suspense>`. */
export function TrailSteps(props: StepsProps) {
  return (
    <Suspense
      fallback={<TrailStepList {...props} serverSolved={[]} closing={null} pending />}
    >
      <AccountSteps {...props} />
    </Suspense>
  );
}
