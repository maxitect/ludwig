"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Credit } from "@/components/brand/credit";
import { revealCaseClosing } from "@/lib/actions/trail";
import { markCaseOpen } from "@/utils/case-file-open";
import { cn } from "@/utils/cn";
import { readProgress } from "@/utils/local-progress";
import { CaseFile } from "./case-file";
import { Postmark, RedTick, WaxSeal } from "./file-things";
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
  pending = false,
}: {
  slots: TrailSlot[];
  serverSolved: string[] | null;
  /** True while this stands in for the account's list. */
  pending?: boolean;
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
  const settled = signedOut ? local !== NOTHING_LOCAL : !pending;
  const arrived = useRef(false);
  // A press on a link into the file can beat this list or its script: the browser then jumps in a file still closed,
  // or before the solved steps change its height. Once the list is final, open the file and go there again.
  useEffect(() => {
    if (!settled || arrived.current) return;
    arrived.current = true;
    const target = document.getElementById(window.location.hash.slice(1));
    if (!target?.closest(".cf-spread")) return;
    markCaseOpen();
    target.scrollIntoView();
  }, [settled]);

  const solved = signedOut ? local.solved : new Set(serverSolved);
  const states = trailStepStates(slots, solved);

  const entries = slots.flatMap((slot, index) =>
    slot.released && states[index] === "solved" && facts[slot.id]
      ? [{ position: slot.position, sentence: facts[slot.id] }]
      : [],
  );

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="steps-heading" className="flex flex-col gap-5">
        <Credit
          id="steps-heading"
          top="Seven envelopes, one a day"
          bottom="The steps"
          className="m-0 [&>span:first-child]:text-sm [&>span:last-child]:text-2xl"
        />
        <ol className="m-0 flex list-none flex-col gap-5 p-0">
          {slots.map((slot, index) => (
            <TrailStepItem
              key={slot.position}
              slot={slot}
              state={states[index]}
            />
          ))}
        </ol>
      </section>
      <CaseFile
        lines={slots.length - 1}
        entries={entries}
        closing={signedOut ? local.closing : closing}
        closingFailed={signedOut && local.closingFailed}
        solvedSteps={solved.size}
      />
    </div>
  );
}

const TILT = ["-0.8deg", "0.7deg", "-0.4deg", "0.9deg", "-0.6deg", "0.5deg", "-0.9deg"];

/** The envelope's back: the flap closed down to the seal, or opened up above it with the bottom folds showing. */
function EnvelopeLines({ sealed }: { sealed: boolean }) {
  return (
    <svg aria-hidden="true" className="cf-envelope-lines" viewBox="0 0 100 100" preserveAspectRatio="none">
      {sealed ? (
        <>
          <path d="M0 0 L50 50 L100 0" className="fill-ink" opacity={0.18} transform="translate(0 4)" />
          <path d="M0 0 L50 46 L100 0 Z" className="fill-paper-shade stroke-ink" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        </>
      ) : (
        <path d="M0 100 L50 48 L100 100 M0 0 L22 30 M100 0 L78 30" fill="none" className="stroke-ink" strokeWidth={1.5} opacity={0.3} vectorEffect="non-scaling-stroke" />
      )}
    </svg>
  );
}

/** The opened flap, standing up behind whatever comes out of the envelope; `behindLetter` tucks it under the letter's foot. */
function OpenFlap({ behindLetter }: { behindLetter: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={cn("relative z-0 -mb-0.5 block h-10 w-full shrink-0", behindLetter && "-mt-[5.5rem]")}
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
    >
      <path d="M0 40 L50 1 L100 40 Z" className="fill-paper stroke-ink" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      <path d="M9 40 L50 9 L91 40" fill="none" className="stroke-ink" strokeWidth={1} opacity={0.3} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function TrailStepItem({
  slot,
  state,
}: {
  slot: TrailSlot;
  state: TrailStepState;
}) {
  const sealed = state === "unreleased" || state === "locked";
  const number = (
    <span aria-hidden="true" className="font-display text-3xl leading-none font-bold">
      {slot.position}
    </span>
  );
  return (
    <li
      data-state={state}
      className="relative flex flex-col"
      style={{ rotate: TILT[(slot.position - 1) % TILT.length] }}
    >
      <span className="sr-only">Step {slot.position}</span>
      {state === "open" && slot.released && (
        <div className="paper-sheet relative z-10 mx-[6%] flex flex-col gap-2 p-4 pb-16 shadow-none sm:p-5 sm:pb-16">
          <p className="m-0 font-display text-xs font-semibold tracking-[0.1em] uppercase">
            Step {slot.position} · Today&apos;s clue
          </p>
          <Link
            href={slot.href}
            prefetch={false}
            className="self-start font-display text-2xl font-bold tracking-[0.02em] uppercase underline decoration-2 underline-offset-4"
          >
            {slot.title}
          </Link>
          {slot.leadIn && <p className="m-0 max-w-2xl">{slot.leadIn}</p>}
        </div>
      )}
      {!sealed && <OpenFlap behindLetter={state === "open"} />}
      <div
        className={cn(
          "paper-sheet relative z-20 flex min-h-32 flex-1 items-end gap-3 p-3 pt-0",
          !sealed && "min-h-24",
        )}
      >
        <EnvelopeLines sealed={sealed} />
        <Postmark day={slot.postmark} className="absolute top-2 right-3 w-[4.5rem]" />
        {state === "solved" && <RedTick className="absolute right-4 bottom-2 w-12" />}
        {sealed && <WaxSeal number={slot.position} className="absolute top-[46%] left-1/2 size-10 -translate-1/2" />}
        {number}
        <div className="relative flex min-w-0 flex-1 flex-col justify-end">
          {!slot.released ? (
            <p className="m-0 text-sm font-medium">
              {slot.opens ? `Opens ${slot.opens}.` : "Not released yet."}
            </p>
          ) : state === "locked" ? (
            <>
              <p className="m-0 font-semibold text-ink-soft">{slot.title}</p>
              <p className="m-0 flex items-center gap-1 text-sm">
                <Lock aria-hidden="true" className="size-4" />
                Solve step {slot.position - 1} first.
              </p>
            </>
          ) : state === "solved" ? (
            <>
              <Link
                href={slot.href}
                prefetch={false}
                className="self-start pr-16 font-semibold underline underline-offset-4"
              >
                {slot.title}
              </Link>
              <p className="m-0 font-display text-xs font-semibold tracking-[0.1em] text-ludwig-red uppercase">
                Solved
              </p>
            </>
          ) : (
            <p aria-hidden="true" className="m-0 text-sm font-medium">
              Opened {slot.postmark}.
            </p>
          )}
        </div>
      </div>
    </li>
  );
}
