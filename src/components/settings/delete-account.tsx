"use client";

import { useActionState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteAccount, type DeleteAccountState } from "@/lib/actions/account";

export function DeleteAccount({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState<
    DeleteAccountState,
    FormData
  >(deleteAccount, {});
  return (
    <section className="flex flex-col gap-4 border-2 border-destructive p-5">
      <h2 className="font-display text-2xl font-bold uppercase tracking-[0.04em]">
        Delete account
      </h2>
      <div className="flex flex-col gap-2">
        <p>
          Deleting your account removes your progress, solves and stats,
          favourites, settings, Desk unlocks, sign-in sessions and email
          preferences. It cannot be undone.
        </p>
        <p>
          What stays: anonymous play counts that were never tied to your
          account, and database backups, which roll off within 6 hours.
        </p>
      </div>
      <div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="destructive">
              Delete my account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <form action={formAction} className="grid gap-4" noValidate>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {email}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently deletes the account {email} and everything
                  tied to it. Enter your password to confirm.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <div className="flex flex-col gap-1">
                <Label htmlFor="delete-password">Password</Label>
                <Input
                  id="delete-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  aria-invalid={state.error ? true : undefined}
                  aria-describedby={state.error ? "delete-error" : undefined}
                />
                {state.error && (
                  <p
                    id="delete-error"
                    role="alert"
                    className="text-sm font-semibold underline decoration-2 underline-offset-4"
                  >
                    {state.error}
                  </p>
                )}
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep my account</AlertDialogCancel>
                <Button type="submit" variant="destructive" disabled={pending}>
                  Delete for good
                </Button>
              </AlertDialogFooter>
            </form>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </section>
  );
}
