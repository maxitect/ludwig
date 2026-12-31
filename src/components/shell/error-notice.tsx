"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Credit } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { reportBrowserError } from "@/lib/sentry/browser";
import { isOutage } from "@/utils/outage";
import { TRY_AGAIN_EVENT } from "./optional-part";

const linkClass =
  "font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * What a page shows in place of content it could not read. Never a 404 nor `noindex`, which would tell a search engine
 * the page has gone. An outage gets the service notice; any other failure may not pass, so it promises nothing.
 */
export function ErrorNotice({ error, retry }: { error: unknown; retry: () => void }) {
  const outage = isOutage(error);
  // A server error has a digest and was reported there.
  const fromBrowser = !(typeof error === "object" && error !== null && "digest" in error && error.digest);
  useEffect(() => {
    if (fromBrowser) reportBrowserError(error);
  }, [error, fromBrowser]);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-6 px-4 py-16">
      <title>{`${outage ? "Service disruption" : "Something broke"} | Ludwig.`}</title>
      <Credit level={1} top="Sorry" bottom={outage ? "Service disruption" : "Something broke"} />
      <p className="max-w-prose text-lg">
        {outage
          ? "Ludwig cannot reach its puzzles at the moment. The fault is on our side, not yours, and anything already saved to your account is safe. We are working on it and will be back as soon as we can."
          : "This page could not be shown. Try again, and if it happens twice, come back a little later."}
      </p>
      <Button
        type="button"
        onClick={() => {
          window.dispatchEvent(new Event(TRY_AGAIN_EVENT));
          retry();
        }}
      >
        Try again
      </Button>
      <Link href="/about" prefetch={false} className={linkClass}>
        About this site
      </Link>
    </main>
  );
}
