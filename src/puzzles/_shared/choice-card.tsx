import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/utils/cn";

/** One choice of a native radio group, drawn as a card: Tab enters the group, the arrow keys move the choice. */
export function ChoiceCard({
  className,
  children,
  ...radio
}: Pick<
  ComponentProps<"input">,
  "name" | "value" | "checked" | "onChange" | "className"
> & { children: ReactNode }) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-3 border-2 border-border shadow-[3px_3px_0_var(--cast)] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring has-[:disabled]:cursor-default has-[:disabled]:shadow-none",
        radio.checked
          ? "bg-primary text-primary-foreground"
          : "bg-card text-card-foreground has-[:disabled]:border-muted-foreground has-[:disabled]:text-muted-foreground",
        className,
      )}
    >
      <input type="radio" {...radio} className="sr-only" />
      <span aria-hidden="true">{radio.checked ? "✓" : "○"}</span>
      {children}
    </label>
  );
}
