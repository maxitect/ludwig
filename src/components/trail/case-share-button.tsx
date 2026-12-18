"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { shareMessage, sharePayload } from "@/utils/share-payload";
import { buildTrailShare } from "@/utils/share-text";
import { useHydrated } from "@/utils/use-hydrated";

/** Shares the closed case: its title, that it is closed and the steps solved. Never a fact or the closing text. */
export function CaseShareButton({ solved, total }: { solved: number; total: number }) {
  const hydrated = useHydrated();
  const [message, setMessage] = useState<string | null>(null);

  async function share() {
    const { text, url } = buildTrailShare({ solved, total }, window.location.origin);
    setMessage(null);
    setMessage(shareMessage(await sharePayload(text, url)));
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="secondary" onClick={share} disabled={!hydrated}>
        Share
      </Button>
      <p role="status" aria-live="polite" className="m-0 max-w-48 empty:sr-only">
        {message}
      </p>
    </div>
  );
}
