"use client";

import { Check, Lock } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { readProgress } from "@/utils/local-progress";
import { CaseFile } from "./case-file";
import {
  type TrailSlot,
  type TrailStepState,
  trailStepStates,
} from "./trail-step-states";

async function readLocalSolved(slots: TrailSlot[]) {
  const ids = slots.flatMap((slot) => (slot.released ? [slot.id] : []));
  const entries = await Promise.all(ids.map((id) => readProgress(id)));
  return new Set(ids.filter((_, index) => entries[index]?.completedAt));
}

/**
 * The seven steps with the soft lock. Solved steps come from the account (`serverSolved`) when signed in
 * and from `localStorage` when `serverSolved` is null. The lock lives on this page only.
 */
export function TrailStepList({
  slots,
  serverSolved,
  facts,
  closing,
}: {
  slots: TrailSlot[];
  serverSolved: string[] | null;
  closing: string;
  /** The fact sentence of each released step, by its puzzle id. Shown only for the steps the player has solved. */
  facts: Readonly<Record<string, string>>;
}) {
  const [local, setLocal] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    if (serverSolved !== null) return;
    let current = true;
    readLocalSolved(slots).then((solved) => {
      if (current) setLocal(solved);
    });
    return () => {
      current = false;
    };
  }, [slots, serverSolved]);

  const solved = serverSolved === null ? local : new Set(serverSolved);
  const states = trailStepStates(slots, solved);

  const entries = slots.flatMap((slot, index) =>
    slot.released && states[index] === "solved" && facts[slot.id]
      ? [{ position: slot.position, sentence: facts[slot.id] }]
      : [],
  );
  const closed = states[states.length - 1] === "solved";

  return (
    <div className="flex flex-col gap-6">
      <ol className="paper-sheet m-0 flex list-none flex-col p-0">
        {slots.map((slot, index) => (
          <TrailStepItem
            key={slot.position}
            slot={slot}
            state={states[index]}
          />
        ))}
      </ol>
      <CaseFile entries={entries} closing={closed ? closing : null} />
    </div>
  );
}

function TrailStepItem({
  slot,
  state,
}: {
  slot: TrailSlot;
  state: TrailStepState;
}) {
  return (
    <li
      data-state={state}
      className="flex items-start gap-4 border-b-2 border-current p-4 last:border-b-0"
    >
      <span
        aria-hidden="true"
        className="w-8 shrink-0 font-display text-3xl leading-none font-bold"
      >
        {slot.position}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="sr-only">Step {slot.position}</span>
        {!slot.released ? (
          <p className="m-0 opacity-70">
            {slot.opens ? `Opens ${slot.opens}.` : "Not released yet."}
          </p>
        ) : state === "locked" ? (
          <>
            <p className="m-0 text-lg font-semibold opacity-70">{slot.title}</p>
            <p className="m-0 flex items-center gap-1 text-sm">
              <Lock aria-hidden="true" className="size-4" />
              Solve step {slot.position - 1} first.
            </p>
          </>
        ) : (
          <>
            <Link
              href={slot.href}
              prefetch={false}
              className="self-start text-lg font-semibold underline underline-offset-4"
            >
              {slot.title}
            </Link>
            {state === "open" && slot.leadIn && (
              <p className="m-0 max-w-2xl text-sm">{slot.leadIn}</p>
            )}
          </>
        )}
      </div>
      {state === "solved" && (
        <Badge variant="outline" className="border-current text-inherit">
          <Check aria-hidden="true" />
          Solved
        </Badge>
      )}
    </li>
  );
}
