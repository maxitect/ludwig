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
import { trailCardState } from "./trail-card-state";

/**
 * Links to the trail while it is public: a teaser before step 1, the open count after, gone 14 days past the air date.
 * Identical for every visitor, so it adds no cache variant. The count is taken again at request time, because the
 * prerendered page can outlive London midnight; the prerendered card holds its place.
 */
export async function TrailCard({ className }: { className?: string }) {
  if (!(await isTrailTeaserOpen()) || (await isTrailCardOver())) return null;
  return (
    <OptionalPart>
      <Suspense
        fallback={<CardOn today={await getShellDay()} className={className} />}
      >
        <CardNow className={className} />
      </Suspense>
    </OptionalPart>
  );
}

async function CardNow({ className }: { className?: string }) {
  await connection();
  return <CardOn today={londonDate(new Date())} className={className} />;
}

async function CardOn({
  today,
  className,
}: {
  today: string;
  className?: string;
}) {
  const steps = await getTrailSteps(today);
  const state = trailCardState(steps.filter((step) => step.released).length);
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
