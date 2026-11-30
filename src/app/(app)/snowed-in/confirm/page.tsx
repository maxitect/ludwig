import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Credit, GridPaper, Walker } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { formatDay, stepReleaseDate } from "@/config/trail";
import { confirmReminder } from "@/lib/actions/trail-reminder";
import { readTrailConfirmToken } from "@/lib/email/trail-confirm";

export const metadata: Metadata = {
  title: "Confirm your reminder | Ludwig.",
  robots: { index: false },
};

/** Opening the link only asks: mail scanners prefetch links, so the address is confirmed on the button's POST. */
async function Confirm({
  searchParams,
}: Pick<PageProps<"/snowed-in/confirm">, "searchParams">) {
  const { token, done } = await searchParams;
  if (done === "1") {
    return (
      <p role="status">
        Confirmed. You will get one email on {formatDay(stepReleaseDate(1))},
        when the first clue opens, and your address is deleted afterwards.{" "}
        <Link href="/snowed-in" className="font-semibold underline">
          Back to the case
        </Link>
        .
      </p>
    );
  }
  const value = Array.isArray(token) ? token[0] : token;
  if (!value || !readTrailConfirmToken(value)) {
    return (
      <p
        role="alert"
        className="border-2 border-border bg-destructive p-3 text-destructive-foreground"
      >
        This link is not valid.
      </p>
    );
  }
  return (
    <form action={confirmReminder} className="flex flex-col items-start gap-6">
      <input type="hidden" name="token" value={value} />
      <p>
        Send one email when the first clue of The Snowed-In Case opens? Your
        address is deleted afterwards.
      </p>
      <Button type="submit">Confirm</Button>
    </form>
  );
}

export default function ConfirmReminderPage({
  searchParams,
}: PageProps<"/snowed-in/confirm">) {
  return (
    <GridPaper className="flex-1">
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-12 sm:px-8">
        <Credit level={1} top="The Snowed-In Case" bottom="Reminder" />
        <Suspense fallback={<Walker />}>
          <Confirm searchParams={searchParams} />
        </Suspense>
      </main>
    </GridPaper>
  );
}
