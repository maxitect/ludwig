"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  FEEDBACK_BODY_MAX,
  REPLY_EMAIL_MAX,
  reasonsFor,
} from "@/config/feedback";
import { OUTAGE_FORM } from "@/config/outage";
import { submitFeedback, type FeedbackState } from "@/lib/actions/feedback";
import { useHydrated } from "@/utils/use-hydrated";

const notices = {
  limited: "That is five messages in an hour. Try again later.",
  error: "Your message could not be sent. Try again.",
  down: OUTAGE_FORM,
};

/** The puzzle reasons with a `puzzleId`, otherwise the type and site ones. Only what is typed here is sent. */
export function FeedbackForm({
  puzzleId,
  type,
  askReplyEmail = false,
}: {
  puzzleId?: string;
  type?: string;
  askReplyEmail?: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    async (previous: FeedbackState, formData: FormData) =>
      submitFeedback(previous, formData).catch(
        (): FeedbackState => ({ status: "error" }),
      ),
    { status: "idle" },
  );
  // Controlled, because React resets a form after its action and a refused message must not be lost.
  const [reason, setReason] = useState("");
  const [body, setBody] = useState("");
  const [replyEmail, setReplyEmail] = useState("");
  const hydrated = useHydrated();

  if (state.status === "sent") {
    return (
      <p role="status" className="font-semibold">
        Thank you. Your message has been sent.
      </p>
    );
  }

  return (
    // React resets a form after its action, which unticks a controlled radio or checkbox on screen.
    <form action={formAction} onReset={(event) => event.preventDefault()} className="flex flex-col gap-4" noValidate>
      {puzzleId && <input type="hidden" name="puzzleId" value={puzzleId} />}
      {type && <input type="hidden" name="type" value={type} />}
      <fieldset
        className="flex flex-col gap-2"
        aria-describedby={state.errors?.reason ? "feedback-reason-error" : undefined}
      >
        <legend className="mb-2 font-display font-bold tracking-[0.04em] uppercase">
          What is it about?
        </legend>
        {reasonsFor(puzzleId ? "puzzle" : "general").map(({ key, label }) => (
          <label key={key} className="flex min-h-6 items-center gap-3 touch:min-h-11">
            <input
              type="radio"
              name="reason"
              value={key}
              checked={reason === key}
              onChange={() => setReason(key)}
              className="size-5 shrink-0 appearance-none border-2 border-border bg-background checked:bg-foreground checked:shadow-[inset_0_0_0_3px_var(--background)] focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            <span>{label}</span>
          </label>
        ))}
        {state.errors?.reason && (
          <p id="feedback-reason-error" role="alert" className="text-sm font-semibold text-destructive">
            {state.errors.reason}
          </p>
        )}
      </fieldset>
      <label className="flex flex-col gap-2">
        <span className="font-display font-bold tracking-[0.04em] uppercase">
          Your note
        </span>
        <Textarea
          name="body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={FEEDBACK_BODY_MAX}
          required
          aria-invalid={state.errors?.body ? true : undefined}
          aria-describedby={state.errors?.body ? "feedback-body-error" : undefined}
        />
      </label>
      {state.errors?.body && (
        <p id="feedback-body-error" role="alert" className="text-sm font-semibold text-destructive">
          {state.errors.body}
        </p>
      )}
      {askReplyEmail && (
        <>
          <label className="flex flex-col gap-2">
            <span>Email, if you would like a reply (optional)</span>
            <Input
              type="email"
              name="replyEmail"
              autoComplete="email"
              value={replyEmail}
              onChange={(event) => setReplyEmail(event.target.value)}
              maxLength={REPLY_EMAIL_MAX}
              aria-invalid={state.errors?.replyEmail ? true : undefined}
              aria-describedby={state.errors?.replyEmail ? "feedback-email-error" : undefined}
            />
          </label>
          {state.errors?.replyEmail && (
            <p id="feedback-email-error" role="alert" className="text-sm font-semibold text-destructive">
              {state.errors.replyEmail}
            </p>
          )}
        </>
      )}
      <div role="status" className="empty:hidden">
        {(state.status === "limited" || state.status === "error" || state.status === "down") && (
          <p className="font-semibold text-destructive">{notices[state.status]}</p>
        )}
      </div>
      <Button type="submit" className="self-start" disabled={!hydrated || pending}>
        Send
      </Button>
    </form>
  );
}
