"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { markCaseOpen } from "@/utils/case-file-open";
import { cn } from "@/utils/cn";
import { readProgress } from "@/utils/local-progress";
import { type TrailSlot, trailAction } from "./trail-step-states";

const NOTHING_LOCAL = { solved: new Set<string>(), started: false };

/** A fixed width from 1024px, so the line beside it stays put whatever the action reads. */
const ACTION_PLACE = "w-full lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:w-80";

/** Progress comes from the account (`serverSolved`) when signed in and from `localStorage` when `serverSolved` is null. */
export function TrailStartButton({
  slots,
  serverSolved,
}: {
  slots: TrailSlot[];
  serverSolved: string[] | null;
}) {
  const [local, setLocal] = useState(NOTHING_LOCAL);
  useEffect(() => {
    if (serverSolved !== null) return;
    let current = true;
    const ids = slots.flatMap((slot) => (slot.released ? [slot.id] : []));
    Promise.all(ids.map(readProgress)).then((entries) => {
      if (!current) return;
      setLocal({
        solved: new Set(ids.filter((_, index) => entries[index]?.completedAt)),
        started: entries.some(Boolean),
      });
    });
    return () => {
      current = false;
    };
  }, [slots, serverSolved]);

  const signedOut = serverSolved === null;
  const { label, href, first } = trailAction(
    slots,
    signedOut ? local.solved : new Set(serverSolved),
    signedOut && local.started,
  );
  return (
    <>
      {href === null ? (
        <p className={cn(ACTION_PLACE, "m-0 flex h-12 items-center justify-center font-medium text-balance lg:items-start lg:justify-start lg:pt-0.5")}>
          {label}
        </p>
      ) : (
        <Button asChild size="lg" className={ACTION_PLACE}>
          {href.startsWith("#") ? (
            <a href={href} onClick={markCaseOpen}>
              {label}
            </a>
          ) : (
            <Link href={href} prefetch={false}>
              {label}
            </Link>
          )}
        </Button>
      )}
      {/* Kept in place when it does not apply, so nothing below moves once progress is read. */}
      <p className={cn("m-0 text-sm", !first && "invisible")}>
        The first clue takes a few minutes. No account needed.
      </p>
    </>
  );
}
