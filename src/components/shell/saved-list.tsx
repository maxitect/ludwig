"use client";

import { useEffect, useState } from "react";
import { readSavedPuzzles } from "@/utils/saved-puzzles";

/** The offline page's links to what can still be played. */
export function SavedList() {
  const [puzzles, setPuzzles] = useState<Awaited<ReturnType<typeof readSavedPuzzles>>>([]);
  useEffect(() => {
    if (!("caches" in window)) return;
    readSavedPuzzles().then(setPuzzles, () => {});
  }, []);

  if (puzzles.length === 0) return null;
  return (
    <section data-saved-list="" aria-labelledby="saved-puzzles" className="flex w-full flex-col gap-3">
      <h2 id="saved-puzzles" className="font-display text-2xl font-bold tracking-[0.04em] uppercase">
        Saved on this device
      </h2>
      <ul className="flex flex-col">
        {puzzles.map(({ path, title }) => (
          <li key={path} className="border-b-2 border-border">
            {/* A document navigation, which the worker answers from the saved copy. */}
            <a
              href={path}
              className="flex min-h-11 items-center py-2 font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {title}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
