"use client";

import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { Button } from "@/components/ui/button";
import { submitWheelWord } from "@/lib/actions/word-wheel";
import { isNetworkError, isOffline, OFFLINE_ACTION } from "@/utils/connection";
import { cn } from "@/utils/cn";
import { tileClass, tilt } from "../_shared/letter-tiles/letter-tile";
import {
  PuzzleKeyboard,
  showPad,
  useDeviceKeyboard,
  usePadOff,
  useTouch,
} from "../_shared/puzzle-keyboard";
import { BoardCell, PanelCell, SolveLayout } from "../_shared/solve-layout";
import { SolveSlot } from "../_shared/solve-slot";
import type { SolverProps } from "../solver-types";
import { fitFailure } from "./engine";
import { FoundWords } from "./found-words";
import type * as schema from "./schema";

const FoundSheet = lazy(() =>
  import("./found-sheet").then((module) => ({ default: module.FoundSheet })),
);

const MESSAGES = {
  "too-short": (minLength: number) =>
    `Too short: words need at least ${minLength} letters.`,
  "missing-centre": () => "Every word must use the centre letter.",
  letters: () => "That uses a letter more often than the wheel has it.",
  "not-a-word": () => "Not a word we know.",
  duplicate: () => "Already found.",
  error: () => "That word could not be checked. Try again.",
} as const;

const SETTLE_MS = 300;

export function Solver({
  payload: { puzzleId, centre, rim, minLength, thresholds },
  initialState,
  onStateChange,
  registerCheck,
  requestCheck,
  requestReset,
  solved,
}: SolverProps<typeof schema>) {
  const [found, setFound] = useState(initialState?.words ?? []);
  const [word, setWord] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const [foundOpen, setFoundOpen] = useState(false);
  const [foundEverOpened, setFoundEverOpened] = useState(false);
  if (foundOpen && !foundEverOpened) setFoundEverOpened(true);
  const touch = useTouch();
  const deviceKeyboard = useDeviceKeyboard();
  const padOff = usePadOff();
  /** In solve mode with the pad, the wheel, the word and the reply share what the screen has left above it. */
  const oneScreen = !solved && !padOff;
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const settling = useRef(false);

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

  /** On a short screen open rules push the solver down: a move brings the whole of it into view. */
  function showSolver() {
    if (!touch || !oneScreen || !root.current) return;
    const { top } = root.current.getBoundingClientRect();
    root.current.scrollIntoView({ block: "nearest" });
    if (root.current.getBoundingClientRect().top !== top) {
      settling.current = true;
      setTimeout(() => (settling.current = false), SETTLE_MS);
    }
  }

  /** A tap aimed before the wheel moved would land on another tile, so it is dropped. */
  function tapTile(letter: string) {
    if (!settling.current) type(letter);
  }

  function type(letters: string) {
    showSolver();
    setMessage("");
    setWord((current) => (current + letters).slice(0, 9));
    refocus();
  }

  function erase() {
    showSolver();
    setMessage("");
    setWord((current) => current.slice(0, -1));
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

  const rimTiles = rim.map((letter, i) => {
    const angle = (i / rim.length) * 2 * Math.PI - Math.PI / 2;
    return {
      letter,
      left: 50 + Math.cos(angle) * 38,
      top: 50 + Math.sin(angle) * 38,
    };
  });

  const hasTarget = found.some((value) => value.length === 9);
  const tileSize =
    oneScreen &&
    "not-print:touch:size-[clamp(2.75rem,18cqmin,4.5rem)] not-print:touch:text-[length:clamp(1.5rem,11cqmin,2.5rem)]";

  return (
    <SolveLayout
      ref={root}
      className={cn(
        "flex flex-col gap-6 touch:lg:grid touch:lg:grid-cols-[24rem_minmax(0,1fr)]",
        oneScreen
          ? "not-print:touch:min-h-[15.5rem] not-print:touch:flex-1 not-print:touch:justify-center not-print:touch:gap-0 not-print:touch:lg:grid-rows-[minmax(0,28rem)_auto] not-print:touch:lg:content-center not-print:touch:lg:gap-x-6 print:touch:lg:grid-rows-[auto_1fr] print:touch:lg:items-start"
          : "touch:lg:grid-rows-[auto_1fr] touch:lg:items-start",
      )}
    >
      <div
        className={cn(
          "flex flex-col gap-4 panel:contents",
          oneScreen &&
            "not-print:touch:min-h-0 not-print:touch:max-h-96 not-print:touch:flex-1 not-print:touch:md:max-h-112",
        )}
      >
        <BoardCell>
        <div
          className={cn(
            oneScreen &&
              "not-print:touch:flex not-print:touch:min-h-[11.25rem] not-print:touch:flex-1 not-print:touch:items-center not-print:touch:justify-center not-print:touch:pt-1 not-print:touch:[container-type:size]",
          )}
        >
          <div
            role="group"
            aria-label="Wheel letters"
            className={cn(
              "relative mx-auto aspect-square w-full max-w-sm panel:max-w-[min(100cqw,var(--board-h))]",
              oneScreen &&
                "not-print:touch:w-[min(100cqw,100cqh)] not-print:touch:shrink-0 not-print:touch:[container-type:size] not-print:touch:md:max-w-md",
            )}
          >
            {rimTiles.map(({ letter, left, top }, i) => (
              <button
                key={i}
                type="button"
                disabled={solved}
                aria-label={`Letter ${letter}`}
                onClick={() => tapTile(letter)}
                style={{ left: `${left}%`, top: `${top}%`, ...tilt(i) }}
                className={cn(
                  tileClass,
                  "absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer",
                  tileSize,
                )}
              >
                {letter}
              </button>
            ))}
            <button
              type="button"
              disabled={solved}
              aria-label={`Centre letter ${centre}`}
              onClick={() => tapTile(centre)}
              className={cn(
                tileClass,
                "absolute top-1/2 left-1/2 size-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer border-4 bg-foreground text-4xl text-background sm:size-24",
                oneScreen &&
                  "not-print:touch:size-[clamp(3rem,24cqmin,6.5rem)] not-print:touch:text-[length:clamp(1.875rem,13cqmin,3.5rem)]",
              )}
            >
              {centre}
            </button>
          </div>
        </div>
        </BoardCell>
      </div>
      <PanelCell className="panel:flex panel:flex-col panel:gap-4">
        <div
          className={cn(
            "-mt-2 flex flex-col gap-2 panel:mt-0 print:hidden",
            oneScreen &&
              "touch:mt-0 touch:shrink-0 touch:gap-0 touch:pt-1 touch:md:mx-auto touch:md:w-full touch:md:max-w-xl",
          )}
        >
          <label
            htmlFor="wheel-word"
            className={cn(
              "font-display text-sm uppercase",
              oneScreen && "touch:sr-only",
            )}
          >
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
            inputMode={touch && !deviceKeyboard ? "none" : undefined}
            placeholder="Your word"
            disabled={solved}
            value={word}
            maxLength={9}
            aria-describedby="wheel-message"
            onClick={showPad}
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
            className={cn(
              "h-12 border-2 border-border bg-card px-3 font-hand text-3xl text-hand uppercase placeholder:text-transparent focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
              oneScreen &&
                "touch:h-11 touch:w-full touch:min-w-0 touch:text-center touch:placeholder:font-display touch:placeholder:text-base touch:placeholder:text-muted-foreground",
            )}
          />
          <div className={cn("flex gap-3", oneScreen && "touch:hidden")}>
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
              onClick={erase}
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
            className={cn(
              "min-h-6",
              oneScreen &&
                "touch:min-h-5 touch:text-center touch:text-sm touch:leading-5 touch:max-[380px]:text-xs touch:max-[380px]:leading-5",
            )}
          >
            {message}
          </p>
        </div>
      <div
        className={cn(
          "flex flex-col gap-3 touch:lg:col-start-2 touch:lg:row-span-2 touch:lg:row-start-1 print:hidden",
          oneScreen &&
            "not-print:touch:hidden not-print:touch:lg:flex not-print:touch:lg:min-h-0 not-print:touch:lg:overflow-y-auto",
        )}
      >
        <h2 className="font-display text-xl uppercase">
          Found <span className="font-mono tabular-nums">{found.length}</span>
        </h2>
        <FoundWords words={found} thresholds={thresholds} />
      </div>
      </PanelCell>
      {!solved && (
        <SolveSlot>
          <PuzzleKeyboard
            layout="alpha"
            className="pt-2"
            available={new Set([centre, ...rim].map((c) => c.toUpperCase()))}
            onKey={(char) => type(char.toLowerCase())}
            onErase={erase}
          >
            <Button
              type="button"
              size="sm"
              onClick={submit}
              disabled={pending || !word}
            >
              Enter
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setFoundOpen(true)}
            >
              Found{" "}
              <span className="font-mono tabular-nums">{found.length}</span>
            </Button>
          </PuzzleKeyboard>
        </SolveSlot>
      )}
      {foundEverOpened && (
        <Suspense fallback={null}>
          <FoundSheet
            open={foundOpen}
            onOpenChange={setFoundOpen}
            words={found}
            thresholds={thresholds}
            onReset={requestReset}
            onCheck={hasTarget && !solved ? requestCheck : undefined}
          />
        </Suspense>
      )}
    </SolveLayout>
  );
}
