"use client";

import { useEffect, useId, useState } from "react";
import { cn } from "@/utils/cn";
import { ChoiceCard } from "../_shared/choice-card";
import type { SolverProps } from "../solver-types";
import type * as schema from "./schema";

/** The items are one native radio group: Tab enters it, the arrow keys move the choice. */
export function Solver({
  payload: { promptText, items },
  initialState,
  onStateChange,
  registerCheck,
  solved,
}: SolverProps<typeof schema>) {
  const name = useId();
  const [chosen, setChosen] = useState<number | null>(() =>
    items.some(({ position }) => position === initialState?.itemPosition)
      ? (initialState?.itemPosition ?? null)
      : null,
  );

  useEffect(() => {
    registerCheck(() => (chosen === null ? null : { itemPosition: chosen }));
  }, [registerCheck, chosen]);

  return (
    <fieldset
      disabled={solved}
      className="m-0 flex min-w-0 flex-col gap-6 border-0 p-0"
    >
      <legend className="mb-6 text-lg">{promptText}</legend>
      <ul className="grid gap-4 sm:grid-cols-2">
        {items.map(({ position, label }) => {
          const selected = chosen === position;
          return (
            <li key={position} className={cn(solved && !selected && "desk:hidden")}>
              <ChoiceCard
                name={name}
                value={position}
                checked={selected}
                onChange={() => {
                  setChosen(position);
                  onStateChange({ itemPosition: position });
                }}
                className="min-h-16 p-4"
              >
                <span className="font-hand text-2xl sm:text-3xl">{label}</span>
              </ChoiceCard>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
