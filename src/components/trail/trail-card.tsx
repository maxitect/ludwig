import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { OptionalPart } from "@/components/shell/optional-part";
import { getShellDay } from "@/lib/data/london-day";
import {
  getTrailSteps,
  isTrailCardOver,
  isTrailTeaserOpen,
} from "@/lib/data/trail";
import { cn } from "@/utils/cn";
import { londonDate } from "@/utils/london-time";
import { isOutage } from "@/utils/outage";
import { stepsDue, trailCardState } from "./trail-card-state";

/**
 * Links to the trail while it is public: a teaser before step 1, the open count after, gone 14 days past the air date.
 * Identical for every visitor, so it adds no cache variant. The count is taken again at request time, because the
 * prerendered page can outlive London midnight; the prerendered card holds its place.
 */
export async function TrailCard({ className }: { className?: string }) {
  if (!(await isTrailTeaserOpen()) || (await isTrailCardOver())) return null;
  return (
    <OptionalPart>
      <Suspense fallback={<CardInShell className={className} />}>
        <CardNow className={className} />
      </Suspense>
    </OptionalPart>
  );
}

/** The home page is rendered again after midnight, which must not fail for want of a database: its card then counts by the calendar. */
async function CardInShell({ className }: { className?: string }) {
  const today = await getShellDay();
  const count = await getTrailSteps(today).then(released, (error: unknown) => {
    if (!isOutage(error)) throw error;
    return stepsDue(today);
  });
  return <CardWith released={count} className={className} />;
}

const released = (steps: Awaited<ReturnType<typeof getTrailSteps>>) => steps.filter((step) => step.released).length;

async function CardNow({ className }: { className?: string }) {
  await connection();
  const steps = await getTrailSteps(londonDate(new Date()));
  return <CardWith released={released(steps)} className={className} />;
}

function CardWith({ released, className }: { released: number; className?: string }) {
  const state = trailCardState(released);
  return (
    <Card className={cn("max-w-2xl", className)}>
      <CardHeader>
        <CardDescription>A Christmas mystery</CardDescription>
        <CardTitle className="text-2xl">The Snowed-In Case</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p>
          A locked room at a snowbound hotel, six suspects and a ledger of
          debts. An unofficial fan piece with an original story.
        </p>
        <p className="font-semibold" data-testid="trail-card-status">
          {state.line}
        </p>
        <Link
          href="/snowed-in"
          prefetch={false}
          className="self-start font-display text-sm font-semibold tracking-[0.04em] uppercase underline underline-offset-4 after:absolute after:inset-0 focus-visible:outline-none"
        >
          {state.open ? "Open the case" : "Meet the suspects"}
        </Link>
      </CardContent>
    </Card>
  );
}
