"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BoardCell, PanelCell, SolveLayout } from "../_shared/solve-layout";
import { Input } from "@/components/ui/input";
import type { SolverProps } from "../solver-types";
import { TOUCH_QUERY } from "../_shared/puzzle-keyboard/keyboard-store";
import { lettersOf } from "./derive";
import type * as schema from "./schema";

export function Solver({
  payload: { ruleLabel, lines },
  initialState,
  onStateChange,
  registerCheck,
  requestCheck,
  solved,
}: SolverProps<typeof schema>) {
  const [answer, setAnswer] = useState(initialState?.answer ?? "");
  const inputId = useId();
  const hintId = useId();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!window.matchMedia(TOUCH_QUERY).matches) input.current?.focus();
  }, []);

  useEffect(() => {
    registerCheck(() => (lettersOf(answer) ? { answer: answer.trim() } : null));
  }, [registerCheck, answer]);

  return (
    <SolveLayout className="flex flex-col gap-6">
      <BoardCell
        role="region"
        aria-label="The letter, scrollable"
        tabIndex={0}
        className="panel:overflow-y-auto panel:pr-1 panel:pb-1 panel:focus-visible:outline-3 panel:focus-visible:outline-solid panel:focus-visible:outline-offset-2 panel:focus-visible:outline-ring"
      >
      <figure
        aria-label="The letter"
        className="paper-sheet flex flex-col gap-3 p-4 sm:p-6"
      >
        <ol className="flex flex-col gap-2">
          {lines.map((line, position) => (
            <li key={position} className="-indent-6 pl-6 font-hand text-xl text-crayon sm:text-2xl">
              {line}
            </li>
          ))}
        </ol>
      </figure>
      </BoardCell>
      <PanelCell>
      <div className="flex flex-col gap-2">
        <label
          htmlFor={inputId}
          className="font-display text-sm uppercase"
        >
          The hidden message
        </label>
        <p id={hintId} className="text-muted-foreground">
          {ruleLabel}. Spaces, capitals and punctuation do not matter.
          <span className="print:hidden"> Press Enter to check.</span>
        </p>
        <Input
          id={inputId}
          type="text"
          ref={input}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={80}
          value={answer}
          readOnly={solved}
          aria-describedby={hintId}
          onChange={(event) => {
            setAnswer(event.target.value);
            onStateChange({ answer: event.target.value || null });
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              requestCheck?.();
            }
          }}
        />
      </div>
      </PanelCell>
    </SolveLayout>
  );
}
