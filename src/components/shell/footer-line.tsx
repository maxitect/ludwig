import { XIcon } from "lucide-react";
import { cn } from "@/utils/cn";

const focusRing =
  "focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

/** A line that is pressed whole: a button or a link. */
export const footerLinePress = cn("min-w-0 cursor-pointer text-left touch:min-h-11", focusRing);

export function FooterLineAction({ children }: { children: React.ReactNode }) {
  return <span className="font-bold underline underline-offset-4">{children}</span>;
}

export function FooterLineClose({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "grid size-6 shrink-0 cursor-pointer place-items-center hover:bg-foreground hover:text-background touch:size-11",
        focusRing,
      )}
    >
      <XIcon aria-hidden="true" className="size-4" />
      <span className="sr-only">{label}</span>
    </button>
  );
}

/**
 * The one quiet line the solved footer keeps room for, beside its "Another" button: an offer and, where there is
 * something to say no to, a button that closes it. In the 18rem panel its four lines stand taller than the button, which
 * the margin takes from the gaps around it.
 */
export function FooterLine({
  testId,
  onDismiss,
  dismissLabel = "Dismiss",
  children,
}: {
  testId: string;
  onDismiss?: () => void;
  dismissLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="note"
      data-testid={testId}
      className="flex max-w-80 min-w-0 flex-1 items-center gap-1 text-xs leading-3.5 panel:-my-1.5 panel:leading-[13px] touch:-mr-4 touch:gap-0 touch:min-[46rem]:mr-0 touch:min-[46rem]:w-0 touch:min-[46rem]:max-w-none touch:min-[46rem]:min-w-full touch:min-[46rem]:justify-between"
    >
      {children}
      {onDismiss && <FooterLineClose label={dismissLabel} onClick={onDismiss} />}
    </div>
  );
}
