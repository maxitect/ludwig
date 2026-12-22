"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { getShareFacts } from "@/lib/actions/puzzles";
import { trackEvent } from "@/utils/analytics-client";
import { shareMessage, sharePayload } from "@/utils/share-payload";
import { buildShare } from "@/utils/share-text";
import { useHydrated } from "@/utils/use-hydrated";

type ShareFacts = Awaited<ReturnType<typeof getShareFacts>>;

type ShareResultProps = {
  puzzleId: string;
  title: string;
  typeName: string;
  typeKey: string;
  dailyDate: string | null;
  durationMs: number;
  signedIn: boolean;
  /** Where the shared link leads: the puzzle, or the trail's landing for a trail step. */
  to: string;
  /** Beside the button, in the same row. */
  children?: ReactNode;
};

const COPIED_MS = 4000;
const noSubscription = () => () => {};
/** `buildShare` reads the origin for the link alone, and the link is built on a press, after hydration. */
const PRESS_ORIGIN = "http://localhost";
const origin = () => window.location.origin;
const hasShareSheet = () => typeof navigator.share === "function";

/**
 * The result slip and its action. The slip prints the lines `buildShare` produces, so what is shown is what is
 * sent: the share sheet where there is one, the clipboard elsewhere.
 */
export function ShareResult({
  puzzleId,
  title,
  typeName,
  typeKey,
  dailyDate,
  durationMs,
  signedIn,
  to,
  children,
}: ShareResultProps) {
  const hydrated = useHydrated();
  const pageOrigin = useSyncExternalStore(noSubscription, origin, () => PRESS_ORIGIN);
  const sheet = useSyncExternalStore(noSubscription, hasShareSheet, () => false);
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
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

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  const { text, url } = buildShare(
    {
      title,
      typeName,
      typeKey,
      dailyDate,
      durationMs,
      hints: facts ? facts.hints : signedIn ? null : 0,
      streak: facts ? facts.streak : null,
      to,
    },
    pageOrigin,
  );
  const lines = text.split("\n");
  // Hints and streak arrive after the footer, so their lines are held open and the slip never grows.
  const held = Math.max(0, (signedIn ? 4 : 3) - lines.length);

  async function share() {
    setMessage(null);
    const outcome = await sharePayload(text, url);
    if (outcome === "shared" || outcome === "copied") {
      trackEvent({ kind: "shared", puzzleId });
    }
    if (outcome === "copied") {
      setCopied(true);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(false), COPIED_MS);
    }
    setMessage(shareMessage(outcome));
  }

  return (
    <>
      <ul
        aria-label="The result that will be shared"
        data-testid="share-slip"
        data-copied={copied}
        className="paper-sheet relative m-0 max-w-full list-none px-3 py-2 font-mono text-xs leading-snug break-words data-[copied=true]:border-primary touch:py-1.5 touch:leading-tight panel:px-2 panel:py-1.5 panel:text-[11px] panel:leading-tight"
      >
        {lines.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
        {Array.from({ length: held }, (_, index) => (
          <li key={`held-${index}`} aria-hidden="true" className="invisible">
            &nbsp;
          </li>
        ))}
        {copied && (
          <li aria-hidden="true" className="absolute top-0 right-2 -translate-y-1/2 bg-inherit px-1 leading-none font-bold uppercase text-primary">
            Copied
          </li>
        )}
      </ul>
      <div className="flex flex-wrap items-center gap-3 touch:gap-2 panel:gap-2">
        <Button
          className="touch:px-3 touch:text-xs panel:px-3 panel:text-xs"
          onClick={share}
          disabled={!hydrated || facts === undefined}
        >
          <span className="grid">
            <span aria-hidden="true" className="invisible col-start-1 row-start-1">
              Share result
            </span>
            <span className="col-start-1 row-start-1">
              {sheet ? "Share result" : "Copy result"}
            </span>
          </span>
        </Button>
        {children}
        <p role="status" aria-live="polite" className="max-w-48 empty:sr-only">
          {message}
        </p>
      </div>
    </>
  );
}
