"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Credit, Walker } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import {
  QUICK_PLAY_KINDS,
  kindCollectionHref,
  PICK_TIMEOUT_MS,
  QUICK_PLAY_MAX_IDS,
  RESUME_WINDOW_DAYS,
} from "@/config/quick-play";
import { pickPuzzle } from "@/lib/actions/quick-play";
import { readProgressSummary } from "@/utils/local-progress";
import { readOfferedIds, recordOffered } from "@/utils/quick-play-session";

const linkClass =
  "font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

const DAY_MS = 86_400_000;

/** What this browser holds, newest first and within the action's limits, so a long history never fails the pick. */
function localHistory() {
  const entries = readProgressSummary();
  const cutoff = Date.now() - RESUME_WINDOW_DAYS * DAY_MS;
  return {
    solvedIds: entries
      .filter(({ completedAt }) => completedAt !== undefined)
      .toSorted((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
      .slice(0, QUICK_PLAY_MAX_IDS)
      .map(({ puzzleId }) => puzzleId),
    resumeIds: entries
      .filter(
        ({ completedAt, startedAt }) =>
          completedAt === undefined && startedAt >= cutoff,
      )
      .toSorted((a, b) => b.startedAt - a.startedAt)
      .slice(0, QUICK_PLAY_MAX_IDS)
      .map(({ puzzleId }) => puzzleId),
  };
}

type State = "picking" | "finished" | "failed" | "stalled";

/** Picks each time the page is shown, not only on mount, because the router keeps a left route's state and shows it again. A pick that has not moved the page on within `PICK_TIMEOUT_MS` fails visibly, so the walker is never all there is; retrying it reloads, because the router runs Server Actions one at a time and a new pick would wait behind the stuck one. */
export function QuickPlay({ kind, label }: { kind?: string; label: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>("picking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    const timeout = setTimeout(() => setState("stalled"), PICK_TIMEOUT_MS);
    pickPuzzle({ kind, ...localHistory(), offeredIds: readOfferedIds() })
      .then((result) => {
        if (!live) return;
        if (result.status === "pick") {
          recordOffered(result.puzzleId, kind ?? "");
          router.replace(result.href);
        } else {
          clearTimeout(timeout);
          setState(result.status === "finished" ? "finished" : "failed");
        }
      })
      .catch(() => {
        if (!live) return;
        clearTimeout(timeout);
        setState("failed");
      });
    return () => {
      live = false;
      clearTimeout(timeout);
      setState("picking");
    };
  }, [attempt, kind, router]);

  const others = QUICK_PLAY_KINDS.filter(({ key }) => key !== kind);
  const collectionHref = kindCollectionHref(kind);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-6 px-4 py-16">
      <Credit level={1} top="Play" bottom={label} />
      {state === "picking" && <Walker />}
      {state === "finished" && (
        <>
          <p className="max-w-prose text-lg">
            {kind
              ? `You have solved every ${label.toLowerCase()} puzzle there is. Try another kind, or browse the Collection.`
              : "You have solved every puzzle there is."}
          </p>
          {kind && (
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
          )}
          <Link href="/puzzles" className={linkClass}>
            Back to the Collection
          </Link>
        </>
      )}
      {(state === "failed" || state === "stalled") && (
        <>
          <p role="alert" className="max-w-prose text-lg">
            Something went wrong picking a puzzle.
          </p>
          <button
            type="button"
            className={buttonVariants({ variant: "secondary" })}
            onClick={() => {
              if (state === "stalled") return window.location.reload();
              setState("picking");
              setAttempt((count) => count + 1);
            }}
          >
            Try again
          </button>
          <Link href={collectionHref} className={linkClass}>
            {collectionHref === "/puzzles"
              ? "Back to the Collection"
              : `Browse ${label.toLowerCase()} puzzles`}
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
