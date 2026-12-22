"use client";

import { ShareIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";
import { promptInstall, useInstallOffer } from "@/utils/install-store";

type Offer = NonNullable<ReturnType<typeof useInstallOffer>>;

/** The steps for a browser that installs by hand. */
export function InstallSteps({ offer }: { offer: "ios" | "mac" }) {
  if (offer === "mac") return <>Choose File, then Add to Dock.</>;
  return (
    <>
      Tap Share <ShareIcon aria-hidden="true" className="inline size-4 align-text-bottom" />, then Add to Home Screen.
    </>
  );
}

/** "Install the app" as a link among others: a button where the browser has a prompt, else its steps under it. */
export function InstallItem({
  offer,
  className,
  stepsClassName,
}: {
  offer: Offer;
  className?: string;
  stepsClassName?: string;
}) {
  if (offer === "prompt") {
    return (
      <button type="button" onClick={promptInstall} className={cn("cursor-pointer text-left", className)}>
        Install the app
      </button>
    );
  }
  return (
    <details>
      <summary className={cn("cursor-pointer list-none [&::-webkit-details-marker]:hidden", className)}>
        Install the app
      </summary>
      <p className={cn("m-0 pt-2 text-sm", stepsClassName)}>
        <InstallSteps offer={offer} />
      </p>
    </details>
  );
}

export function InstallMenuItem() {
  const offer = useInstallOffer();
  if (!offer) return null;
  return (
    <div className="flex flex-col pb-4">
      <InstallItem
        offer={offer}
        stepsClassName="px-4"
        className="block w-full px-4 py-3 font-display text-lg font-semibold tracking-[0.04em] uppercase hover:bg-foreground hover:text-background focus-visible:outline-3 focus-visible:outline-solid focus-visible:-outline-offset-3 focus-visible:outline-ring"
      />
    </div>
  );
}

export function InstallFooterItem() {
  const offer = useInstallOffer();
  return offer && <InstallItem offer={offer} className="underline underline-offset-4" />;
}

const inlineButton =
  "cursor-pointer font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

/** The one line the solved footer shows after a first solve, with the links it stands in for. */
export function InstallLine({
  offer,
  onDismiss,
  children,
}: {
  offer: Offer;
  onDismiss: () => void;
  children?: ReactNode;
}) {
  return (
    <div role="note" data-testid="install-line" className="flex max-w-96 min-w-0 flex-1 basis-60 items-start gap-1 text-xs leading-3.5 panel:leading-[13px]">
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="m-0">
          {offer === "mac" ? "Puzzles in your Dock, full screen. " : "Puzzles on your home screen, full screen. "}
          {offer === "prompt" ? (
            <button type="button" onClick={promptInstall} className={inlineButton}>
              Install
            </button>
          ) : (
            <InstallSteps offer={offer} />
          )}
        </p>
        {children && <p className="m-0 flex flex-wrap gap-x-4 gap-y-1">{children}</p>}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 cursor-pointer p-1 hover:bg-foreground hover:text-background focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <XIcon aria-hidden="true" className="size-4" />
        <span className="sr-only">Dismiss the install offer</span>
      </button>
    </div>
  );
}
