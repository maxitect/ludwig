"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { getShareFacts } from "@/lib/actions/puzzles";
import { trackEvent } from "@/utils/analytics-client";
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
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ text, url });
        trackEvent({ kind: "shared", puzzleId });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      trackEvent({ kind: "shared", puzzleId });
      setMessage("Copied to the clipboard.");
    } catch {
      setMessage("The result could not be copied.");
    }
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
