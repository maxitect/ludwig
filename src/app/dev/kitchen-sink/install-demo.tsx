"use client";

import { InstallItem, InstallLine } from "@/components/shell/install-offer";

const link = "underline underline-offset-4";
const noop = () => {};

/** The install offer in each state a browser can put it in; a browser with nothing to offer draws none of it. */
export function InstallDemo() {
  return (
    <div className="flex flex-col gap-6">
      {(["prompt", "ios", "mac"] as const).map((offer) => (
        <div key={offer} data-testid={`install-demo-${offer}`} className="flex flex-wrap items-start gap-8">
          <p className="m-0 w-16 font-mono text-xs">{offer}</p>
          <InstallItem offer={offer} className={link} />
          <InstallLine offer={offer} onDismiss={noop}>
            <a href="#top" className={link}>
              Another anagram puzzle
            </a>
          </InstallLine>
        </div>
      ))}
    </div>
  );
}
