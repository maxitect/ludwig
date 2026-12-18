"use client";

import { useEffect } from "react";
import { reportBrowserError } from "@/lib/sentry/browser";
import { themeInitScript } from "@/utils/theme";
import { fontVariables } from "./fonts";
import "./globals.css";

/** Replaces the root layout when a render error reaches the top. A server error has a digest and was reported there. Retrying reloads the page: `reset` would re-render the same failed (for example cut-off) response. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    if (!error.digest) reportBrowserError(error);
  }, [error]);

  return (
    <html lang="en-GB" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-dvh flex-col items-start justify-center gap-4 bg-background p-6 text-foreground">
        <title>Something broke | Ludwig.</title>
        <h1 className="font-display text-3xl font-bold tracking-[0.04em] uppercase">
          Something broke
        </h1>
        <p className="font-semibold">This page could not be shown.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="border-2 border-border px-3 py-1 font-display font-bold tracking-[0.04em] uppercase focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
