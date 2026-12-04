"use client";

import type { ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/utils/cn";

/** Something lying in the case file that can be picked up: pressing it holds it up large over the page. */
export function PickUp({
  label,
  title,
  children,
  held,
  className,
  heldClassName,
}: {
  /** The trigger's accessible name, e.g. "Pick up Exhibit A". */
  label: string;
  /** The held view's heading, for screen readers. */
  title: string;
  children: ReactNode;
  held: ReactNode;
  className?: string;
  heldClassName?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger
        aria-label={label}
        className={cn(
          "block w-full cursor-zoom-in text-left transition-[translate,rotate] duration-200 hover:-translate-y-1 hover:rotate-0 focus-visible:-translate-y-1 motion-reduce:transition-none",
          className,
        )}
      >
        {children}
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className={cn(
          "cf-held max-h-[calc(100dvh-2rem)] overflow-y-auto border-0 bg-transparent p-0 shadow-none [transform:none] sm:max-w-3xl",
          heldClassName,
        )}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        {held}
      </DialogContent>
    </Dialog>
  );
}
