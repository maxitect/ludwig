"use client";

import { catchError, type ErrorInfo } from "next/error";
import { startTransition, useEffect } from "react";

/** Sent by the error notice's "Try again", which asks the server for the whole page, the parts left out of it included. */
export const TRY_AGAIN_EVENT = "ludwig:try-again";

function LeftOut({ reset }: Pick<ErrorInfo, "reset">) {
  useEffect(() => {
    const restore = () => startTransition(reset);
    window.addEventListener(TRY_AGAIN_EVENT, restore);
    return () => window.removeEventListener(TRY_AGAIN_EVENT, restore);
  }, [reset]);
  return null;
}

/**
 * A part of a page that can be left out: when its read fails, it goes and the page stays. The server reports the error.
 * In the header this hides the account slot without offering to sign in, as the visitor may be signed in, and leaves
 * the stored theme and view alone.
 */
export const OptionalPart = catchError((_props: object, { reset }) => <LeftOut reset={reset} />);
