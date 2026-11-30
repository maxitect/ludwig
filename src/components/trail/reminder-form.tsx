"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  requestTrailReminder,
  type TrailReminderState,
} from "@/lib/actions/trail-reminder";

const initialState: TrailReminderState = { status: "idle" };

export function ReminderForm({ defaultEmail }: { defaultEmail?: string }) {
  const [state, formAction, pending] = useActionState(
    requestTrailReminder,
    initialState,
  );

  if (state.status === "sent") {
    return (
      <p role="status" className="max-w-xl border-2 border-border p-3">
        If that address can receive email, a link is on its way. Open it and
        press Confirm to get the reminder.
      </p>
    );
  }

  const error =
    state.status === "limited"
      ? "Too many attempts. Try again later."
      : state.error;
  return (
    <form
      action={formAction}
      noValidate
      className="flex max-w-xl flex-col gap-3"
    >
      <Label htmlFor="trail-reminder-email">Email me when it starts</Label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          id="trail-reminder-email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.email ?? defaultEmail}
          aria-invalid={error ? true : undefined}
          aria-describedby="trail-reminder-note"
        />
        <Button type="submit" disabled={pending}>
          Remind me
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
      <p id="trail-reminder-note" className="text-sm">
        One email when the first clue opens, nothing else. Your address is
        deleted afterwards.
      </p>
    </form>
  );
}
