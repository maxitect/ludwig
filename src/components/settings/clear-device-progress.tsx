"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { clearAllProgress } from "@/utils/local-progress";

export function ClearDeviceProgress() {
  const [cleared, setCleared] = useState<number | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <p>
        Signed out, your progress is saved in this browser only. Clearing it
        removes every puzzle you started or finished here. Nothing on the
        server changes, because nothing was sent there.
      </p>
      <div className="flex items-center gap-4">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setCleared(clearAllProgress())}
        >
          Clear progress on this device
        </Button>
        {cleared !== null && (
          <p role="status" className="font-semibold">
            {cleared === 0
              ? "Nothing was saved here."
              : `Cleared ${cleared} ${cleared === 1 ? "puzzle" : "puzzles"}.`}
          </p>
        )}
      </div>
    </div>
  );
}
