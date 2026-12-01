"use client";

import { Check, Lock } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { revealCaseClosing } from "@/lib/actions/trail";
import { readProgress } from "@/utils/local-progress";
import { CaseFile } from "./case-file";
import {
  type TrailSlot,
  type TrailStepState,
  trailStepStates,
} from "./trail-step-states";

type LocalCase = {
  solved: ReadonlySet<string>;
  closing: string | null;
  closingFailed: boolean;
};

const NOTHING_LOCAL: LocalCase = {
  solved: new Set(),
  closing: null,
  closingFailed: false,
};

/** The steps this browser has solved and, when the last one is among them, the closing the server gives for its stored accusation. */
async function readLocalCase(slots: TrailSlot[]): Promise<LocalCase> {
  const released = slots.flatMap((slot) => (slot.released ? [slot] : []));
  const entries = await Promise.all(released.map(({ id }) => readProgress(id)));
  const solved = new Set(
    released.flatMap(({ id }, index) =>
      entries[index]?.completedAt ? [id] : [],
    ),
  );
  const last = slots.at(-1);
  if (!last?.released || !solved.has(last.id)) {
    return { ...NOTHING_LOCAL, solved };
  }
  try {
    const closing = await revealCaseClosing(
      last.id,
      entries[released.indexOf(last)]?.state,
    );
    return { solved, closing, closingFailed: false };
  } catch {
    return { solved, closing: null, closingFailed: true };
  }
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
  /** The fact sentence of each released step, by its puzzle id. Shown only for the steps the player has solved. */
  facts: Readonly<Record<string, string>>;
  /** The closing text when the account has solved the last step. Signed out it is fetched for the stored accusation. */
  closing: string | null;
}) {
  const [local, setLocal] = useState(NOTHING_LOCAL);
  useEffect(() => {
    if (serverSolved !== null) return;
    let current = true;
    readLocalCase(slots).then((read) => {
      if (current) setLocal(read);
    });
    return () => {
      current = false;
    };
  }, [slots, serverSolved]);

  const signedOut = serverSolved === null;
  const solved = signedOut ? local.solved : new Set(serverSolved);
  const states = trailStepStates(slots, solved);

  const entries = slots.flatMap((slot, index) =>
    slot.released && states[index] === "solved" && facts[slot.id]
      ? [{ position: slot.position, sentence: facts[slot.id] }]
      : [],
  );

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
      <CaseFile
        entries={entries}
        closing={signedOut ? local.closing : closing}
        closingFailed={signedOut && local.closingFailed}
      />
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
