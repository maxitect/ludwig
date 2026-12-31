"use client";

import { catchError } from "next/error";

/**
 * A part of a page that can be left out: when its read fails, it goes and the page stays. The server reports the error.
 * In the header this hides the account slot without offering to sign in, as the visitor may be signed in, and leaves
 * the stored theme and view alone.
 */
export const OptionalPart = catchError(() => null);
