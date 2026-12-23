"use client";

import { ShareIcon } from "lucide-react";
import { cn } from "@/utils/cn";
import { FooterLine, FooterLineAction, footerLinePress } from "./footer-line";
import { installStepsOpened, promptInstall, useInstallOffer } from "@/utils/install-store";

type Offer = NonNullable<ReturnType<typeof useInstallOffer>>;

function ShareStep() {
  return (
    <>
      Share <ShareIcon aria-hidden="true" className="inline size-[1.2em] align-text-bottom" />, then Add to Home Screen.
    </>
  );
}

/** The steps for a browser that installs by hand. */
export function InstallSteps({ offer }: { offer: "ios" | "mac" }) {
  if (offer === "mac") return <>Choose File, then Add to Dock.</>;
  return (
    <>
      Tap <ShareStep />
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
    <details onToggle={(event) => event.currentTarget.open && installStepsOpened()}>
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

/** The one line the solved footer shows after a first solve, beside its "Another" button. */
export function InstallLine({ offer, onDismiss }: { offer: Offer; onDismiss: () => void }) {
  return (
    <FooterLine testId="install-line" onDismiss={onDismiss} dismissLabel="Dismiss the install offer">
      {offer === "prompt" ? (
        <button type="button" onClick={promptInstall} className={footerLinePress}>
          Full screen, and plays offline. <FooterLineAction>Install</FooterLineAction>
        </button>
      ) : (
        <p className="m-0 min-w-0">
          {offer === "mac" ? (
            "To play offline: File, then Add to Dock."
          ) : (
            <>
              To play offline: tap <ShareStep />
            </>
          )}
        </p>
      )}
    </FooterLine>
  );
}
