import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Credit, GridPaper, Walker } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { FROM_DAILY_EMAIL } from "@/config/prompts";
import { confirmDailyEmail } from "@/lib/actions/daily-email";
import { readDailyConfirmToken } from "@/lib/email/daily-confirm";

export const metadata: Metadata = {
  title: "Confirm your morning puzzles",
  robots: { index: false },
};

/** Opening the link only asks: mail scanners prefetch links, so the address is confirmed on the button's POST. */
async function Confirm({ searchParams }: Pick<PageProps<"/daily-email/confirm">, "searchParams">) {
  const { token, done } = await searchParams;
  if (done === "1") {
    return (
      <p role="status">
        Confirmed. The day&apos;s puzzles will arrive each morning, with a link in every email that stops them.{" "}
        <Link href={`/sign-up?from=${FROM_DAILY_EMAIL}`} prefetch={false} className="font-semibold underline">
          Create an account
        </Link>{" "}
        to keep your progress on any device.
      </p>
    );
  }
  const value = Array.isArray(token) ? token[0] : token;
  if (!value || !readDailyConfirmToken(value)) {
    return (
      <p role="alert" className="border-2 border-border bg-destructive p-3 text-destructive-foreground">
        This link is not valid.
      </p>
    );
  }
  return (
    <form action={confirmDailyEmail} className="flex flex-col items-start gap-6">
      <input type="hidden" name="token" value={value} />
      <p>Send the day&apos;s puzzles to this address each morning? You can stop them from any email.</p>
      <Button type="submit">Confirm</Button>
    </form>
  );
}

export default function ConfirmDailyEmailPage({ searchParams }: PageProps<"/daily-email/confirm">) {
  return (
    <GridPaper className="flex-1">
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-12 sm:px-8">
        <Credit level={1} top="Tomorrow's puzzles" bottom="Confirm" />
        <Suspense fallback={<Walker />}>
          <Confirm searchParams={searchParams} />
        </Suspense>
      </main>
    </GridPaper>
  );
}
