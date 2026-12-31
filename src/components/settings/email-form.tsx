"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changeEmail, type ChangeEmailState } from "@/lib/actions/account";

export function EmailForm({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState<ChangeEmailState, FormData>(
    changeEmail,
    {},
  );
  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <h2 className="font-display text-2xl font-bold uppercase tracking-[0.04em]">
        Email address
      </h2>
      <p>
        Your address is <strong>{email}</strong>. To change it, we send a
        confirmation to this address and then a link to the new one. Nothing
        changes until you use both.
      </p>
      <div className="flex flex-col gap-1">
        <Label htmlFor="newEmail">New email address</Label>
        <Input
          id="newEmail"
          name="email"
          type="email"
          defaultValue={state.email}
          autoComplete="email"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "newEmail-error" : undefined}
        />
        {state.error && (
          <p
            id="newEmail-error"
            className="text-sm font-semibold underline decoration-2 underline-offset-4"
          >
            {state.error}
          </p>
        )}
      </div>
      <div className="flex items-center gap-4">
        <Button type="submit" disabled={pending}>
          Change email
        </Button>
        {state.sentTo && (
          <p role="status" className="font-semibold">
            Check your inbox. We have sent a confirmation to your current
            address.
          </p>
        )}
      </div>
    </form>
  );
}
