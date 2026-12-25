"use client";

import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { FoundWords } from "./found-words";

type FoundSheetProps = ComponentProps<typeof FoundWords> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReset?: () => void;
  /** Asks for the check again, once the nine-letter word is in the list. */
  onCheck?: () => void;
};

/** The phone list of found words. It lives apart from the solver so the dialog code loads on the first open. */
export function FoundSheet({
  open,
  onOpenChange,
  onReset,
  onCheck,
  ...found
}: FoundSheetProps) {
  const closeThen = (act: () => void) => () => {
    onOpenChange(false);
    act();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[85dvh] gap-0 pb-[env(safe-area-inset-bottom)] outline-none"
        // Focus on the list itself would ring it as soon as the sheet opens.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
      >
        <SheetHeader>
          <SheetTitle>
            Found{" "}
            <span className="font-mono tabular-nums">{found.words.length}</span>
          </SheetTitle>
          <SheetDescription className="sr-only">
            Your rating and the words you have found.
          </SheetDescription>
        </SheetHeader>
        <div
          tabIndex={0}
          className="flex min-h-0 flex-col gap-3 overflow-y-auto px-4 pb-2 focus-visible:outline-3 focus-visible:outline-solid focus-visible:-outline-offset-3 focus-visible:outline-ring"
        >
          <FoundWords {...found} />
        </div>
        <SheetFooter className="flex-row">
          {onCheck && <Button onClick={closeThen(onCheck)}>Check</Button>}
          {onReset && (
            <Button
              variant="secondary"
              disabled={!found.words.length}
              onClick={closeThen(onReset)}
            >
              Reset
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
