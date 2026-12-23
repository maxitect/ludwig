"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { FooterLineClose } from "@/components/shell/footer-line";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PRIVACY_PATH } from "@/config/analytics";
import { requestDailyEmail, type DailyEmailState } from "@/lib/actions/daily-email";

const initialState: DailyEmailState = { status: "idle" };

/** A request that never reaches the site answers in the field, not with the page's error screen. */
const send: typeof requestDailyEmail = async (previous, formData) => {
  try {
    return await requestDailyEmail(previous, formData);
  } catch {
    return { status: "invalid", error: "That did not send. Try again.", email: String(formData.get("email") ?? "") };
  }
};

/** The address field the morning email's line opens, in the place of the solved footer's buttons. */
export function DailyEmailForm({ onSent, onClose }: { onSent: () => void; onClose: () => void }) {
  const [state, formAction, pending] = useActionState(send, initialState);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.focus({ preventScroll: true }), []);
  // On a small phone the footer scrolls inside itself, with the field or its error under the fold.
  useEffect(() => {
    field.current?.form?.scrollIntoView({ block: "nearest" });
  }, [state]);
  useEffect(() => {
    if (state.status === "sent") onSent();
  }, [state.status, onSent]);
  const error = state.status === "limited" ? "Too many attempts. Try again later." : state.error;
  return (
    <form
      action={formAction}
      noValidate
      data-testid="daily-email-form"
      className="flex w-full max-w-md min-w-0 basis-full flex-col gap-1"
    >
      <p id="daily-email-note" className="m-0 text-xs">
        Your email, for every morning until you stop it.{" "}
        <Link href={PRIVACY_PATH} prefetch={false} className="underline underline-offset-4">
          Privacy
        </Link>
      </p>
      <div className="flex items-center gap-2">
        <Input
          ref={field}
          name="email"
          type="email"
          autoComplete="email"
          aria-label="Your email address"
          aria-describedby="daily-email-note"
          aria-invalid={error ? true : undefined}
          defaultValue={state.email}
          className="h-10 min-w-0 flex-1 touch:h-11"
        />
        <Button type="submit" size="sm" disabled={pending} className="touch:h-11">
          Send
        </Button>
        <FooterLineClose label="Close without sending" onClick={onClose} />
      </div>
      {error && (
        <p role="alert" className="m-0 text-xs font-semibold text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
