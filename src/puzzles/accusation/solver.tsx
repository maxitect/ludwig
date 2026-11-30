"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import type { SolverProps } from "../solver-types";
import { KINDS, type Kind } from "./schema";
import type * as schema from "./schema";

const LEGENDS: Record<Kind, string> = {
  who: "Who",
  how: "How",
  when: "When",
};

type Chosen = Partial<Record<Kind, string>>;

/** Each kind is one native radio group: Tab enters it once, the arrow keys move the choice. */
export function Solver({
  payload: { brief, options },
  initialState,
  onStateChange,
  registerCheck,
  requestCheck,
  solved,
}: SolverProps<typeof schema>) {
  const name = useId();
  const [chosen, setChosen] = useState<Chosen>(() =>
    Object.fromEntries(
      (initialState?.choices ?? [])
        .filter(({ kind, optionId }) =>
          options.some((option) => option.id === optionId && option.kind === kind),
        )
        .map(({ kind, optionId }) => [kind, optionId]),
    ),
  );
  const complete = chosen.who && chosen.how && chosen.when;

  useEffect(() => {
    registerCheck(() =>
      chosen.who && chosen.how && chosen.when
        ? { who: chosen.who, how: chosen.how, when: chosen.when }
        : null,
    );
  }, [registerCheck, chosen]);

  function choose(kind: Kind, optionId: string) {
    const next = { ...chosen, [kind]: optionId };
    setChosen(next);
    onStateChange({
      choices: KINDS.flatMap((k) => {
        const id = next[k];
        return id ? [{ kind: k, optionId: id }] : [];
      }),
    });
  }

  return (
    <div className="flex flex-col gap-6" data-testid="accusation">
      <p data-testid="accusation-brief" className="paper-sheet p-3">
        {brief}
      </p>
      {KINDS.map((kind) => (
        <fieldset
          key={kind}
          disabled={solved}
          data-testid={`accusation-${kind}`}
          className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0"
        >
          <legend className="mb-3 font-display text-lg font-bold tracking-[0.04em] uppercase">
            {LEGENDS[kind]}
          </legend>
          <ul className="grid gap-3 sm:grid-cols-2">
            {options
              .filter((option) => option.kind === kind)
              .map(({ id, label }) => {
                const selected = chosen[kind] === id;
                return (
                  <li key={id}>
                    <label
                      className={cn(
                        "flex min-h-14 cursor-pointer items-center gap-3 border-2 border-border p-3 shadow-[3px_3px_0_var(--cast)] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring has-[:disabled]:cursor-default has-[:disabled]:shadow-none",
                        selected
                          ? "bg-primary text-primary-foreground"
                          : "bg-card text-card-foreground has-[:disabled]:border-muted-foreground has-[:disabled]:text-muted-foreground",
                      )}
                    >
                      <input
                        type="radio"
                        name={`${name}-${kind}`}
                        value={id}
                        checked={selected}
                        onChange={() => choose(kind, id)}
                        className="sr-only"
                      />
                      <span aria-hidden="true">{selected ? "✓" : "○"}</span>
                      <span>{label}</span>
                    </label>
                  </li>
                );
              })}
          </ul>
        </fieldset>
      ))}
      <div>
        <Button onClick={requestCheck} disabled={solved || !complete}>
          Accuse
        </Button>
      </div>
    </div>
  );
}
