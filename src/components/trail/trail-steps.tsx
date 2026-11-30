import { Suspense } from "react";
import { getSolvedPuzzleIds } from "@/lib/data/attempts";
import { getCurrentUser } from "@/lib/data/user";
import type { TrailSlot } from "./trail-step-states";
import { TrailStepList } from "./trail-step-list";

type CaseProps = {
  facts: Readonly<Record<string, string>>;
  closing: string;
};

async function AccountSteps({
  slots,
  ...caseProps
}: { slots: TrailSlot[] } & CaseProps) {
  const user = await getCurrentUser();
  const ids = slots.flatMap((slot) => (slot.released ? [slot.id] : []));
  const solved = user ? [...(await getSolvedPuzzleIds(ids))] : null;
  return <TrailStepList slots={slots} serverSolved={solved} {...caseProps} />;
}

/** The step list is the same for everyone; only the solved marks depend on the player, so they sit behind `<Suspense>`. */
export function TrailSteps({
  slots,
  ...caseProps
}: { slots: TrailSlot[] } & CaseProps) {
  return (
    <Suspense
      fallback={<TrailStepList slots={slots} serverSolved={[]} {...caseProps} />}
    >
      <AccountSteps slots={slots} {...caseProps} />
    </Suspense>
  );
}
