"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { getShareFacts } from "@/lib/actions/puzzles";
import { trackEvent } from "@/utils/analytics-client";
import { shareMessage, sharePayload } from "@/utils/share-payload";
import { buildShare } from "@/utils/share-text";
import { useHydrated } from "@/utils/use-hydrated";

type ShareFacts = Awaited<ReturnType<typeof getShareFacts>>;

type ShareButtonProps = {
  puzzleId: string;
  title: string;
  typeName: string;
  dailyDate: string | null;
  durationMs: number;
  signedIn: boolean;
  /** Where the shared link leads: the puzzle, or the trail's landing for a trail step. */
  to: string;
};

/** Shares a spoiler-free line per fact and a tagged link: the share sheet where there is one, the clipboard elsewhere. */
export function ShareButton({
  puzzleId,
  title,
  typeName,
  dailyDate,
  durationMs,
  signedIn,
  to,
}: ShareButtonProps) {
  const hydrated = useHydrated();
  // Read before the press: a share sheet needs the press itself, so nothing may be awaited first.
  const [facts, setFacts] = useState<ShareFacts | undefined>(
    signedIn ? undefined : null,
  );
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    let current = true;
    getShareFacts(puzzleId)
      .catch(() => null)
      .then((result) => {
        if (current) setFacts(result);
      });
    return () => {
      current = false;
    };
  }, [puzzleId, signedIn]);

  async function share() {
    const { text, url } = buildShare(
      {
        title,
        typeName,
        dailyDate,
        durationMs,
        hints: facts ? facts.hints : signedIn ? null : 0,
        streak: facts ? facts.streak : null,
        to,
      },
      window.location.origin,
    );
    setMessage(null);
    const outcome = await sharePayload(text, url);
    if (outcome === "shared" || outcome === "copied") {
      trackEvent({ kind: "shared", puzzleId });
    }
    setMessage(shareMessage(outcome));
  }

  return (
    <>
      <Button
        variant="secondary"
        onClick={share}
        disabled={!hydrated || facts === undefined}
      >
        Share
      </Button>
      <p role="status" aria-live="polite" className="max-w-48 empty:sr-only">
        {message}
      </p>
    </>
  );
}
