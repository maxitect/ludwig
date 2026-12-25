"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { submitWheelWord } from "@/lib/actions/word-wheel";
import { isNetworkError, isOffline, OFFLINE_ACTION } from "@/utils/connection";
import { cn } from "@/utils/cn";
import { tileClass, tilt } from "../_shared/letter-tiles/letter-tile";
import { BoardCell, PanelCell, SolveLayout } from "../_shared/solve-layout";
import type { SolverProps } from "../solver-types";
import { fitFailure, ratingFor } from "./engine";
import type * as schema from "./schema";

const MESSAGES = {
  "too-short": (minLength: number) =>
    `Too short: words need at least ${minLength} letters.`,
  "missing-centre": () => "Every word must use the centre letter.",
  letters: () => "That uses a letter more often than the wheel has it.",
  "not-a-word": () => "Not a word we know.",
  duplicate: () => "Already found.",
  error: () => "That word could not be checked. Try again.",
} as const;

const byLengthThenAlpha = (a: string, b: string) =>
  a.length - b.length || a.localeCompare(b);

export function Solver({
  payload: { puzzleId, centre, rim, minLength, thresholds },
  initialState,
  onStateChange,
  registerCheck,
  requestCheck,
  solved,
}: SolverProps<typeof schema>) {
  const [found, setFound] = useState(initialState?.words ?? []);
  const [word, setWord] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const status = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const target = found.find((value) => value.length === 9);
    registerCheck(() => (target ? { word: target } : null));
  }, [found, registerCheck]);

  // An open phone keyboard leaves the reply below the visible page.
  useEffect(() => {
    if (message) status.current?.scrollIntoView({ block: "nearest" });
  }, [message]);

  /** A mouse player goes on typing after a button. On touch, focusing the field would raise the keyboard over the wheel. */
  function refocus() {
    if (!window.matchMedia("(pointer: coarse)").matches) input.current?.focus();
  }

  function type(letters: string) {
    setMessage("");
    setWord((current) => (current + letters).slice(0, 9));
    refocus();
  }

  function submit() {
    if (pending || !word) return;
    const failure = fitFailure({ centre, rim }, minLength, word);
    if (failure) return setMessage(MESSAGES[failure](minLength));
    if (found.includes(word)) return setMessage(MESSAGES.duplicate());
    if (isOffline()) return setMessage(OFFLINE_ACTION);
    const submitted = word;
    startTransition(async () => {
      const response = await submitWheelWord(puzzleId, submitted).catch(
        (error) => (isNetworkError(error) ? ("offline" as const) : null),
      );
      if (response === "offline") return setMessage(OFFLINE_ACTION);
      if (!response?.ok) return setMessage(MESSAGES.error());
      if (response.result !== "accepted") {
        return setMessage(MESSAGES[response.result](minLength));
      }
      const next = [...found, submitted];
      setFound(next);
      setWord("");
      setMessage(`${submitted.toUpperCase()} added.`);
      onStateChange({ words: next });
      if (response.isTarget) {
        registerCheck(() => ({ word: submitted }));
        requestCheck?.();
      }
    });
  }

  const rating = ratingFor(found.length, thresholds);
  const rimTiles = rim.map((letter, i) => {
    const angle = (i / rim.length) * 2 * Math.PI - Math.PI / 2;
    return {
      letter,
      left: 50 + Math.cos(angle) * 38,
      top: 50 + Math.sin(angle) * 38,
    };
  });

  return (
    <SolveLayout className="flex flex-col gap-6 touch:lg:grid touch:lg:grid-cols-[24rem_minmax(0,1fr)] touch:lg:grid-rows-[auto_1fr] touch:lg:items-start">
      <div className="flex flex-col gap-4 panel:contents">
        <BoardCell>
        <div
          role="group"
          aria-label="Wheel letters"
          className="relative mx-auto aspect-square w-full max-w-sm panel:max-w-[min(100cqw,var(--board-h))]"
        >
          {rimTiles.map(({ letter, left, top }, i) => (
            <button
              key={i}
              type="button"
              disabled={solved}
              aria-label={`Letter ${letter}`}
              onClick={() => type(letter)}
              style={{ left: `${left}%`, top: `${top}%`, ...tilt(i) }}
              className={cn(
                tileClass,
                "absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer",
              )}
            >
              {letter}
            </button>
          ))}
          <button
            type="button"
            disabled={solved}
            aria-label={`Centre letter ${centre}`}
            onClick={() => type(centre)}
            className={cn(
              tileClass,
              "absolute top-1/2 left-1/2 size-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer border-4 bg-foreground text-4xl text-background sm:size-24",
            )}
          >
            {centre}
          </button>
        </div>
        </BoardCell>
      </div>
      <PanelCell className="panel:flex panel:flex-col panel:gap-4">
        <div className="-mt-2 flex flex-col gap-2 panel:mt-0 print:hidden">
          <label htmlFor="wheel-word" className="font-display text-sm uppercase">
            Your word
          </label>
          <input
            ref={input}
            id="wheel-word"
            type="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="done"
            disabled={solved}
            value={word}
            maxLength={9}
            aria-describedby="wheel-message"
            onChange={(event) => {
              setMessage("");
              setWord(event.target.value.toLowerCase().replace(/[^a-z]/g, ""));
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                submit();
              }
            }}
            className="h-12 border-2 border-border bg-card px-3 font-hand text-3xl text-hand uppercase focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <div className="flex gap-3">
            <Button
              type="button"
              onClick={submit}
              disabled={solved || pending || !word}
            >
              Enter
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setMessage("");
                setWord((current) => current.slice(0, -1));
                refocus();
              }}
              disabled={solved || !word}
            >
              Delete
            </Button>
          </div>
          <p
            ref={status}
            id="wheel-message"
            role="status"
            data-testid="wheel-message"
            className="min-h-6"
          >
            {message}
          </p>
        </div>
      <div className="flex flex-col gap-3 touch:lg:col-start-2 touch:lg:row-span-2 touch:lg:row-start-1 print:hidden">
        <h2 className="font-display text-xl uppercase">
          Found <span className="font-mono tabular-nums">{found.length}</span>
        </h2>
        <p data-testid="wheel-rating">
          {rating ? `Rating: ${rating}.` : "No rating yet."} Average at{" "}
          {thresholds.average} words, Good at {thresholds.good}, Genius at{" "}
          {thresholds.genius}.
        </p>
        <ul
          aria-label="Found words"
          className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-lg uppercase"
        >
          {found.toSorted(byLengthThenAlpha).map((value) => (
            <li key={value} className={cn(value.length === 9 && "font-bold")}>
              {value}
            </li>
          ))}
        </ul>
      </div>
      </PanelCell>
    </SolveLayout>
  );
}
