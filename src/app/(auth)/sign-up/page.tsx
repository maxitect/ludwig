import type { Metadata } from "next";
import { Suspense } from "react";
import { Wordmark } from "@/components/brand";
import { Card, CardContent } from "@/components/ui/card";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { isConfirmedSubscriber } from "@/lib/data/daily-subscribers";
import { readDailyConfirmToken } from "@/lib/email/daily-confirm";
import { safeRedirectPath } from "@/utils/safe-redirect-path";

export const metadata: Metadata = { title: "Create an account" };

async function SignUpFromSearch({ searchParams }: Pick<PageProps<"/sign-up">, "searchParams">) {
  const { next, from, token } = await searchParams;
  const source = Array.isArray(from) ? from[0] : from;
  const signed = Array.isArray(token) ? token[0] : token;
  const subscriberId = signed ? readDailyConfirmToken(signed) : null;
  return (
    <SignUpForm
      next={safeRedirectPath(Array.isArray(next) ? next[0] : next)}
      from={source}
      token={subscriberId ? signed : undefined}
      // Someone who gets the morning email has already chosen it; anyone else, one who stopped it too, starts with the box empty.
      emailChosen={subscriberId !== null && (await isConfirmedSubscriber(subscriberId))}
    />
  );
}

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-12">
      <Wordmark variant="ink-splat" className="w-full max-w-64" />
      <Card className="w-full">
        <CardContent className="flex flex-col gap-8">
          <h1 className="font-display uppercase tracking-[0.04em]">
            <span className="block text-lg font-light">Join the case</span>
            <span className="block text-4xl font-bold">Sign up</span>
          </h1>
          <Suspense
            fallback={
              <div className="invisible">
                <SignUpForm next={safeRedirectPath(undefined)} />
              </div>
            }
          >
            <SignUpFromSearch searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
