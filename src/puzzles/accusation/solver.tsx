"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { BriefSheet } from "../_shared/brief-sheet";
import { ChoiceCard } from "../_shared/choice-card";
import { BoardCell, PanelCell, SolveLayout } from "../_shared/solve-layout";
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
    <SolveLayout className="flex flex-col gap-6" data-testid="accusation">
      <PanelCell part="head">
        <BriefSheet brief={brief} />
      </PanelCell>
      <BoardCell className="panel:grid panel:h-full panel:grid-cols-3 panel:gap-4 panel:overflow-y-auto panel:pr-1 panel:pb-1">
        {KINDS.map((kind) => (
          <fieldset
            key={kind}
            disabled={solved}
            data-testid={`accusation-${kind}`}
            className="m-0 mb-6 flex min-w-0 flex-col gap-3 border-0 p-0 panel:mb-0 panel:gap-2"
          >
            <legend className="mb-3 font-display text-lg font-bold tracking-[0.04em] uppercase panel:mb-2">
              {LEGENDS[kind]}
            </legend>
            <ul className="grid gap-3 sm:grid-cols-2 panel:grid-cols-1 panel:gap-2">
              {options
                .filter((option) => option.kind === kind)
                .map(({ id, label }) => (
                  <li key={id}>
                    <ChoiceCard
                      name={`${name}-${kind}`}
                      value={id}
                      checked={chosen[kind] === id}
                      onChange={() => choose(kind, id)}
                      className="min-h-14 p-3 panel:min-h-12 panel:p-2"
                    >
                      <span>{label}</span>
                    </ChoiceCard>
                  </li>
                ))}
            </ul>
          </fieldset>
        ))}
      </BoardCell>
      <PanelCell part="foot">
        <Button onClick={requestCheck} disabled={solved || !complete}>
          Accuse
        </Button>
      </PanelCell>
    </SolveLayout>
  );
}
