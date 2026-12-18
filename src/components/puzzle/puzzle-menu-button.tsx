import { EllipsisVerticalIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

/** On touch the button shows once the bottom slot holds something, or always where `always` says there is no slot (a stage type's header). */
export function PuzzleMenuButton({ always, className, ...props }: ComponentProps<typeof Button> & { always?: boolean }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Puzzle menu"
      className={cn(
        "hidden",
        always ? "touch:inline-flex" : "touch:group-has-[[data-solve-slot]:not(:empty)]/solve:inline-flex",
        className,
      )}
      {...props}
    >
      <EllipsisVerticalIcon aria-hidden="true" />
    </Button>
  );
}
