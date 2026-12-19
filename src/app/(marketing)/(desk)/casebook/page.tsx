import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Credit } from "@/components/brand";
import { ViewSwitch } from "@/components/desk/view-switch";
import { getCurrentUser } from "@/lib/data/user";

export const metadata: Metadata = {
  title: "Casebook",
  description: "Your solves, times and streaks.",
  robots: { index: false },
};

/**
 * The Casebook's heading. Its pages are the stage's (the layout's), so they are the open book in the Desk's scene where
 * one shows, and today's 2D Casebook under this heading where none does. Over the scene the heading sits at the top of
 * the frame, as the Desk's does, and steps aside while a leaf turns: the leaf rises through the top of the frame.
 */
export default function CasebookPage() {
  return (
    <>
      <Credit
        level={1}
        top="Your progress"
        bottom="Casebook"
        className="-mt-[18px] pr-[7.5rem] [&>span:last-child]:mt-4 book:absolute book:top-11 book:left-4 book:z-20 book:mt-0 book:flex book:w-max book:max-w-[calc(100%-9.5rem)] sm:book:max-w-[calc(100%-11.5rem)] book:-translate-y-1/2 book:cursor-text book:p-0 book:[&>span:last-child]:mt-0 sm:book:left-8 book:flex-wrap book:items-baseline book:gap-x-2 book:gap-y-1 book:tracking-[0.12em] book:*:text-[clamp(0.875rem,min(1.6vw,3svh),1.375rem)] book:*:leading-none book:transition-opacity book:duration-150 book:group-has-[[data-book-leaf=true]]/stage:opacity-0"
      />
      <ViewSwitch to="scene" />
      <Suspense fallback={null}>
        <SignedIn />
      </Suspense>
    </>
  );
}

/** A stale session cookie gets past the proxy; the stage then renders no pages, and this sends the player to sign in. */
async function SignedIn() {
  if (!(await getCurrentUser({ disableCookieCache: true }))) redirect("/sign-in?next=/casebook");
  return null;
}
