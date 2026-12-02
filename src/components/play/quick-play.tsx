"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Credit, Walker } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import {
  QUICK_PLAY_KINDS,
  RESUME_WINDOW_DAYS,
  resolveKind,
} from "@/config/quick-play";
import { pickPuzzle } from "@/lib/actions/quick-play";
import { readProgressSummary } from "@/utils/local-progress";
import { readOfferedIds, recordOffered } from "@/utils/quick-play-session";

const linkClass =
  "font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

const DAY_MS = 86_400_000;

function localHistory() {
  const entries = readProgressSummary();
  const cutoff = Date.now() - RESUME_WINDOW_DAYS * DAY_MS;
  return {
    solvedIds: entries
      .filter(({ completedAt }) => completedAt !== undefined)
      .map(({ puzzleId }) => puzzleId),
    resumeIds: entries
      .filter(
        ({ completedAt, startedAt }) =>
          completedAt === undefined && startedAt >= cutoff,
      )
      .toSorted((a, b) => b.startedAt - a.startedAt)
      .map(({ puzzleId }) => puzzleId),
  };
}

type State = "picking" | "finished" | "failed";

/** Picks after mount, because a signed-out player's progress is only in this browser, then replaces itself with the puzzle's URL. */
export function QuickPlay({ kind }: { kind?: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>("picking");
  const [attempt, setAttempt] = useState(0);
  const started = useRef(-1);
  const label = resolveKind(kind, kind ? [kind] : [])?.label ?? "Any puzzle";

  useEffect(() => {
    if (started.current === attempt) return;
    started.current = attempt;
    pickPuzzle({ kind, ...localHistory(), offeredIds: readOfferedIds() })
      .then((result) => {
        if (result.status === "pick") {
          recordOffered(result.puzzleId, kind ?? "");
          router.replace(result.href);
        } else {
          setState(result.status === "finished" ? "finished" : "failed");
        }
      })
      .catch(() => setState("failed"));
  }, [attempt, kind, router]);

  const others = QUICK_PLAY_KINDS.filter(({ key }) => key !== kind);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-6 px-4 py-16">
      <Credit level={1} top="Play" bottom={label} />
      {state === "picking" && <Walker />}
      {state === "finished" && (
        <>
          <p className="max-w-prose text-lg">
            You have solved every {label.toLowerCase()} puzzle there is. Try
            another kind, or browse the Collection.
          </p>
          <ul className="flex flex-wrap gap-3">
            {others.map(({ key, label: otherLabel }) => (
              <li key={key}>
                <Link
                  href={`/play/${key}`}
                  className={buttonVariants({ variant: "secondary" })}
                >
                  {otherLabel}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/puzzles" className={linkClass}>
            Back to the Collection
          </Link>
        </>
      )}
      {state === "failed" && (
        <>
          <p role="alert" className="max-w-prose text-lg">
            Something went wrong picking a puzzle.
          </p>
          <button
            type="button"
            className={buttonVariants({ variant: "secondary" })}
            onClick={() => {
              setState("picking");
              setAttempt((count) => count + 1);
            }}
          >
            Try again
          </button>
          <Link href="/puzzles" className={linkClass}>
            Back to the Collection
          </Link>
        </>
      )}
      <noscript>
        <Link href="/puzzles" className={linkClass}>
          Browse the Collection
        </Link>
      </noscript>
    </main>
  );
}
