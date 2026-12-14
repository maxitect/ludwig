"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { setPuzzleRating } from "@/lib/actions/feedback";
import { useHydrated } from "@/utils/use-hydrated";

const options = [
  { liked: true, label: "Liked it" },
  { liked: false, label: "Not for me" },
];

/** Two toggles under a solved puzzle. Pressing the selected one again takes the rating back. */
export function RatingButtons({
  puzzleId,
  initial,
}: {
  puzzleId: string;
  initial: boolean | null;
}) {
  const [rating, setRating] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const hydrated = useHydrated();

  function press(liked: boolean) {
    const previous = rating;
    const next = rating === liked ? null : liked;
    setRating(next);
    setFailed(false);
    startTransition(async () => {
      const result = await setPuzzleRating(puzzleId, next).catch(() => null);
      if (result?.ok) return;
      setRating(previous);
      setFailed(true);
    });
  }

  return (
    <div role="group" aria-label="Rate this puzzle" className="flex flex-wrap items-center gap-3 panel:gap-2">
      {options.map(({ liked, label }) => (
        <Button
          key={label}
          variant="secondary"
          size="sm"
          aria-pressed={rating === liked}
          disabled={!hydrated || pending}
          onClick={() => press(liked)}
          className="aria-pressed:bg-foreground aria-pressed:text-background"
        >
          {label}
        </Button>
      ))}
      <p role="status" className="basis-full text-sm font-semibold empty:hidden">
        {failed ? "Your rating could not be saved." : ""}
      </p>
    </div>
  );
}
